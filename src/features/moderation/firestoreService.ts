import {
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  type DocumentReference,
  type DocumentSnapshot,
  type Query,
} from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { stripUndefined } from '../../lib/firestore/converter'
import {
  blockDoc,
  blocksCol,
  moderatorDoc,
  reportDoc,
  reportQuotaDoc,
  reportsCol,
  sanctionDoc,
} from '../../lib/firestore/paths'
import type { ReportDecision } from '../../types'
import type { GroupsService, OnError } from '../groups/types'
import { checkBlock, checkDecision, checkReport, checkUnblock, nextSanction } from './guards'
import { publicSanctionReason } from './labels'
import { ModerationError } from './moderationErrors'
import { CONTEXT_AFTER, CONTEXT_BEFORE, nextReportQuota } from './moderationRules'
import type { ModerationService } from './types'

function dataOf<T>(snap: DocumentSnapshot<T>): T | null {
  return snap.exists() ? (snap.data() ?? null) : null
}

function watchDoc<T>(ref: DocumentReference<T>, next: (v: T | null) => void, onError?: OnError) {
  return onSnapshot(
    ref,
    (snap) => next(snap.exists() ? (snap.data({ serverTimestamps: 'estimate' }) ?? null) : null),
    onError,
  )
}

function watchQuery<T>(q: Query<T>, next: (values: T[]) => void, onError?: OnError) {
  return onSnapshot(
    q,
    (snap) => next(snap.docs.map((d) => d.data({ serverTimestamps: 'estimate' }))),
    onError,
  )
}

/**
 * Implementasi Firestore. Index yang dibutuhkan (lihat docs/moderator.md):
 * `reports` (status + createdAt desc) dan (reportedUid + createdAt desc).
 *
 * Catatan waktu: `serverTimestamp()` tidak boleh di dalam array, jadi entri `actions`
 * dan `history` memakai jam perangkat; rules memeriksa selisihnya dengan request.time.
 */
export function createFirestoreModerationService(groups: GroupsService): ModerationService {
  return {
    watchBlocks: (uid, next, onError) =>
      watchQuery(
        query(blocksCol(), where('blockerUid', '==', uid)),
        (blocks) =>
          next(blocks.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis())),
        onError,
      ),

    async block(actor, target) {
      const sanction = dataOf(await getDoc(sanctionDoc(actor.uid)))
      checkBlock(actor, target, sanction, Date.now())
      await setDoc(blockDoc(actor.uid, target.uid), {
        id: `${actor.uid}_${target.uid}`,
        blockerUid: actor.uid,
        blockedUid: target.uid,
        blockedDisplayName: target.displayName,
        blockedPhotoURL: target.photoURL,
        createdAt: serverTimestamp() as Timestamp,
      })
    },

    async unblock(actor, blockedUid) {
      const sanction = dataOf(await getDoc(sanctionDoc(actor.uid)))
      checkUnblock(actor, sanction, Date.now())
      await deleteDoc(blockDoc(actor.uid, blockedUid))
    },

    watchReportQuota: (uid, next, onError) => watchDoc(reportQuotaDoc(uid), next, onError),

    async submitReport(actor, input) {
      const ref = doc(reportsCol())
      await runTransaction(db, async (tx) => {
        const [quotaSnap, sanctionSnap] = await Promise.all([
          tx.get(reportQuotaDoc(actor.uid)),
          tx.get(sanctionDoc(actor.uid)),
        ])
        // Jam perangkat hanya untuk cek awal; rules memeriksa ulang dengan request.time.
        const now = Date.now()
        const quota = dataOf(quotaSnap)
        const report = checkReport(actor, input, quota, dataOf(sanctionSnap), now)
        tx.set(ref, { ...report, id: ref.id, createdAt: serverTimestamp() as Timestamp })
        tx.set(reportQuotaDoc(actor.uid), { ...nextReportQuota(quota, now), id: actor.uid })
      })
      // TODO(Batch 5, A): beri tahu moderator lewat notifikasi bila prioritas 'high'.
      return ref.id
    },

    watchSanction: (uid, next, onError) => watchDoc(sanctionDoc(uid), next, onError),

    watchIsModerator: (uid, next, onError) =>
      onSnapshot(
        moderatorDoc(uid),
        (snap) => next(snap.exists()),
        onError,
      ),

    watchQueue: (statuses, next, onError) =>
      watchQuery(
        query(
          reportsCol(),
          where('status', 'in', statuses),
          orderBy('createdAt', 'desc'),
          limit(100),
        ),
        next,
        onError,
      ),

    watchReport: (id, next, onError) => watchDoc(reportDoc(id), next, onError),

    watchReportsAbout: (uid, next, onError) =>
      watchQuery(
        query(
          reportsCol(),
          where('reportedUid', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(50),
        ),
        next,
        onError,
      ),

    getMessageContext: (groupId, messageId) =>
      groups.getMessageContext(groupId, messageId, CONTEXT_BEFORE, CONTEXT_AFTER),

    async markInReview(moderatorUid, reportId) {
      await runTransaction(db, async (tx) => {
        const [me, report] = await Promise.all([
          tx.get(moderatorDoc(moderatorUid)),
          tx.get(reportDoc(reportId)),
        ])
        if (!me.exists()) throw new ModerationError('forbidden')
        const r = dataOf(report)
        if (!r) throw new ModerationError('not_found')
        if (r.status !== 'open') return
        tx.update(reportDoc(reportId), {
          status: 'in_review',
          reviewerId: moderatorUid,
          updatedAt: serverTimestamp(),
        })
      })
    },

    async decide(moderatorUid, reportId, decision) {
      const first = dataOf(await getDoc(reportDoc(reportId)))
      checkDecision(first, decision)
      // Hapus pesan lewat service grup (transaksi sendiri, juga melepas pin), lalu dicatat.
      if (decision.action === 'delete_message' && first?.target.kind === 'groupMessage') {
        await groups.moderatorDeleteMessage(
          moderatorUid,
          first.target.groupId,
          first.target.messageId,
        )
      }
      await runTransaction(db, async (tx) => {
        const [me, reportSnap] = await Promise.all([
          tx.get(moderatorDoc(moderatorUid)),
          tx.get(reportDoc(reportId)),
        ])
        if (!me.exists()) throw new ModerationError('forbidden')
        const report = dataOf(reportSnap)
        const reason = checkDecision(report, decision)
        if (!report) throw new ModerationError('not_found')
        const uid = decision.action === 'sanction' ? report.reportedUid : undefined
        const current = uid ? dataOf(await tx.get(sanctionDoc(uid))) : null

        const now = Date.now()
        const entry: ReportDecision = {
          action: decision.action,
          level: decision.action === 'sanction' ? decision.level : undefined,
          reason,
          moderatorId: moderatorUid,
          decidedAt: Timestamp.fromMillis(now),
        }
        const closes = decision.action !== 'delete_message'
        // update() tidak melewati converter, jadi field undefined dibuang di sini.
        tx.update(reportDoc(reportId), stripUndefined({
          actions: [...(report.actions ?? []), entry],
          status: closes
            ? decision.action === 'dismiss'
              ? 'dismissed'
              : 'resolved'
            : report.status === 'open'
              ? 'in_review'
              : report.status,
          reviewerId: report.reviewerId ?? moderatorUid,
          ...(closes ? { decision: { ...entry, decidedAt: serverTimestamp() } } : {}),
          updatedAt: serverTimestamp(),
        }))
        if (uid && decision.action === 'sanction') {
          // TODO(Batch 5, A): kirim notifikasi sanksi ke `uid` (tingkat, alasan publik, akhir sanksi).
          const sanction = nextSanction(current, {
            uid,
            level: decision.level,
            publicReason: publicSanctionReason(report.category),
            moderatorId: moderatorUid,
            reportId,
            now,
          })
          tx.set(sanctionDoc(uid), { ...sanction, id: uid })
        }
      })
    },
  }
}
