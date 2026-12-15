import { Timestamp } from 'firebase/firestore'
import type { ReportDecision } from '../../types'
import type { GroupsService, OnError } from '../groups/types'
import { checkBlock, checkDecision, checkReport, checkUnblock, nextSanction } from './guards'
import { publicSanctionReason } from './labels'
import { ModerationError } from './moderationErrors'
import { CONTEXT_AFTER, CONTEXT_BEFORE, nextReportQuota } from './moderationRules'
import type { MockModerationState, MockModerationStore } from './mockStore'
import type { ModerationService, ReportDoc } from './types'

export interface MockModerationOptions {
  store: MockModerationStore
  /** Service grup dummy, untuk konteks pesan dan hapus pesan oleh moderator. */
  groups: GroupsService
  /** Jeda tiruan dalam ms. Default 150; pakai 0 di test. */
  latencyMs?: number
  now?: () => number
}

/** Implementasi `ModerationService` di atas store dummy, dengan pengecekan yang sama. */
export function createMockModerationService(options: MockModerationOptions): ModerationService {
  const { store, groups } = options
  const latency = options.latencyMs ?? 150
  const clock = options.now ?? Date.now
  let nextId = 1

  const wait = () =>
    latency > 0 ? new Promise<void>((r) => setTimeout(r, latency)) : Promise.resolve()
  const stamp = () => Timestamp.fromMillis(clock())

  function watch<T>(read: (s: MockModerationState) => T, next: (value: T) => void, onError?: OnError) {
    let active = true
    const run = () => {
      if (!active) return
      try {
        next(read(store.read()))
      } catch (error) {
        onError?.(error instanceof Error ? error : new Error(String(error)))
      }
    }
    const stop = store.subscribe(run)
    queueMicrotask(run)
    return () => {
      active = false
      stop()
    }
  }

  async function mutate<T>(fn: (s: MockModerationState) => [MockModerationState, T]): Promise<T> {
    await wait()
    let result!: T
    store.update((s) => {
      const [nextState, value] = fn(s)
      result = value
      return nextState
    })
    return result
  }

  const findReport = (s: MockModerationState, id: string) =>
    s.reports.find((r) => r.id === id) ?? null
  const patchReport = (s: MockModerationState, id: string, patch: Partial<ReportDoc>) => ({
    ...s,
    reports: s.reports.map((r) => (r.id === id ? { ...r, ...patch } : r)),
  })
  const requireModerator = (s: MockModerationState, uid: string) => {
    if (!s.moderators.includes(uid)) throw new ModerationError('forbidden')
  }

  return {
    watchBlocks: (uid, next, onError) =>
      watch((s) => s.blocks.filter((b) => b.blockerUid === uid), next, onError),

    block: (actor, target) =>
      mutate((s) => {
        checkBlock(actor, target, s.sanctions[actor.uid], clock())
        const id = `${actor.uid}_${target.uid}`
        const blocks = s.blocks.filter((b) => b.id !== id)
        blocks.unshift({
          id,
          blockerUid: actor.uid,
          blockedUid: target.uid,
          blockedDisplayName: target.displayName,
          blockedPhotoURL: target.photoURL,
          createdAt: stamp(),
        })
        return [{ ...s, blocks }, undefined]
      }),

    unblock: (actor, blockedUid) =>
      mutate((s) => {
        checkUnblock(actor, s.sanctions[actor.uid], clock())
        const id = `${actor.uid}_${blockedUid}`
        return [{ ...s, blocks: s.blocks.filter((b) => b.id !== id) }, undefined]
      }),

    watchReportQuota: (uid, next, onError) => watch((s) => s.quotas[uid] ?? null, next, onError),

    submitReport: (actor, input) =>
      mutate((s) => {
        const now = clock()
        const quota = s.quotas[actor.uid] ?? null
        const report = checkReport(actor, input, quota, s.sanctions[actor.uid], now)
        const id = `r-baru-${nextId++}-${now}`
        // TODO(Batch 5, A): beri tahu moderator lewat notifikasi bila prioritas 'high'.
        return [
          {
            ...s,
            reports: [{ ...report, id, createdAt: stamp() }, ...s.reports],
            quotas: { ...s.quotas, [actor.uid]: nextReportQuota(quota, now) },
          },
          id,
        ]
      }),

    watchSanction: (uid, next, onError) => watch((s) => s.sanctions[uid] ?? null, next, onError),

    watchIsModerator: (uid, next, onError) =>
      watch((s) => s.moderators.includes(uid), next, onError),

    watchQueue: (statuses, next, onError) =>
      watch(
        (s) =>
          s.reports
            .filter((r) => statuses.includes(r.status))
            .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis())
            .slice(0, 100),
        next,
        onError,
      ),

    watchReport: (id, next, onError) => watch((s) => findReport(s, id), next, onError),

    watchReportsAbout: (uid, next, onError) =>
      watch(
        (s) =>
          s.reports
            .filter((r) => r.reportedUid === uid)
            .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis())
            .slice(0, 50),
        next,
        onError,
      ),

    getMessageContext: (groupId, messageId) =>
      groups.getMessageContext(groupId, messageId, CONTEXT_BEFORE, CONTEXT_AFTER),

    markInReview: (moderatorUid, reportId) =>
      mutate((s) => {
        requireModerator(s, moderatorUid)
        const report = findReport(s, reportId)
        if (!report) throw new ModerationError('not_found')
        if (report.status !== 'open') return [s, undefined]
        return [
          patchReport(s, reportId, {
            status: 'in_review',
            reviewerId: moderatorUid,
            updatedAt: stamp(),
          }),
          undefined,
        ]
      }),

    async decide(moderatorUid, reportId, decision) {
      const before = store.read()
      requireModerator(before, moderatorUid)
      const report = findReport(before, reportId)
      checkDecision(report, decision)
      if (decision.action === 'delete_message' && report?.target.kind === 'groupMessage') {
        await groups.moderatorDeleteMessage(
          moderatorUid,
          report.target.groupId,
          report.target.messageId,
        )
      }
      await mutate((s) => {
        const current = findReport(s, reportId)
        const reason = checkDecision(current, decision)
        if (!current) throw new ModerationError('not_found')
        const entry: ReportDecision = {
          action: decision.action,
          level: decision.action === 'sanction' ? decision.level : undefined,
          reason,
          moderatorId: moderatorUid,
          decidedAt: stamp(),
        }
        const closes = decision.action !== 'delete_message'
        let next = patchReport(s, reportId, {
          actions: [...(current.actions ?? []), entry],
          status: closes
            ? decision.action === 'dismiss'
              ? 'dismissed'
              : 'resolved'
            : current.status === 'open'
              ? 'in_review'
              : current.status,
          reviewerId: current.reviewerId ?? moderatorUid,
          decision: closes ? entry : current.decision,
          updatedAt: stamp(),
        })
        if (decision.action === 'sanction' && current.reportedUid) {
          const uid = current.reportedUid
          // TODO(Batch 5, A): kirim notifikasi sanksi ke `uid` (tingkat, alasan publik, akhir sanksi).
          next = {
            ...next,
            sanctions: {
              ...next.sanctions,
              [uid]: nextSanction(next.sanctions[uid] ?? null, {
                uid,
                level: decision.level,
                publicReason: publicSanctionReason(current.category),
                moderatorId: moderatorUid,
                reportId,
                now: clock(),
              }),
            },
          }
        }
        return [next, undefined]
      })
    },
  }
}
