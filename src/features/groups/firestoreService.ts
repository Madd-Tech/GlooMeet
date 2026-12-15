import {
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  documentId,
  endBefore,
  limitToLast,
  where,
  writeBatch,
  type DocumentReference,
  type DocumentSnapshot,
  type Query,
  type QueryConstraint,
  type Transaction,
} from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { converter } from '../../lib/firestore/converter'
import {
  COLLECTIONS,
  groupBan,
  groupBans,
  groupCreateQuotaDoc,
  groupDoc,
  groupJoinRequest,
  groupJoinRequests,
  groupMember,
  groupMemberChangeDoc,
  groupMembers,
  groupMessage,
  groupMessages,
  groupNoteDoc,
  groupPinsDoc,
  groupsCol,
  moderatorDoc,
  sanctionDoc,
} from '../../lib/firestore/paths'
import type { GroupMember } from '../../types'
import { MESSAGE_PAGE_SIZE, type ChatQuery } from './types'
import { GroupError } from './groupErrors'
import { cleanNote } from './groupSettings'
import { canSeeGroup, nextQuota, pickSimilarGroups, type GroupViewer } from './groupRules'
import {
  checkAccept,
  checkChangeRole,
  checkModeration,
  checkJoin,
  checkJoinMessage,
  checkLeave,
  checkManage,
  checkNewGroup,
  updatePins,
  checkRemove,
  checkSend,
  checkSettings,
  checkTransfer,
  memberFromActor,
} from './serviceGuards'
import type { CreateBlockers, GroupsService, JoinBlockers, Membership, OnError } from './types'

const DEFAULT_PAGE_SIZE = 20

/**
 * Filter query sesuai siapa yang melihat. Rules Firestore menolak query yang bisa
 * mengembalikan dokumen terlarang, jadi filter ini wajib ada, bukan sekadar optimasi.
 */
function viewerConstraints(viewer: GroupViewer): QueryConstraint[] {
  if (viewer.limited) {
    return [where('visibility', '==', 'public'), where('studentOnly', '==', false)]
  }
  return canSeeGroup(viewer, { visibility: 'public', studentOnly: true })
    ? []
    : [where('studentOnly', '==', false)]
}

function docsOf<T>(q: Query<T>) {
  return getDocs(q).then((snap) => snap.docs.map((d) => d.data()))
}

function watchDoc<T>(
  ref: DocumentReference<T>,
  next: (value: T | null) => void,
  onError?: OnError,
) {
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

function dataOf<T>(snap: DocumentSnapshot<T>): T | null {
  return snap.exists() ? (snap.data() ?? null) : null
}

/** Semua dokumen `members` milik satu user, dari semua grup. Butuh index collection group. */
const membershipsOf = (uid: string) =>
  query(
    collectionGroup(db, COLLECTIONS.members).withConverter(converter<GroupMember>()),
    where('uid', '==', uid),
  )

/**
 * Penanda di batch yang sama dengan perubahan `memberCount`. Rules memakai uid ini untuk
 * memastikan jumlah anggota hanya berubah bersama dokumen anggotanya.
 */
function markMemberChange(tx: Transaction, groupId: string, uid: string) {
  const ref = groupMemberChangeDoc(groupId)
  tx.set(ref, { id: ref.id, uid, at: serverTimestamp() })
}

function chatQuery(groupId: string, { mode, before }: ChatQuery) {
  return query(
    groupMessages(groupId),
    where('audience', 'in', ['all', mode]),
    orderBy('createdAt'),
    orderBy(documentId()),
    ...(before ? [endBefore(before.createdAt, before.id)] : []),
    limitToLast(MESSAGE_PAGE_SIZE),
  )
}

// Lepas pin dan hapus berbagi transaksi agar penghitung selalu konsisten.
async function moderate(
  uid: string,
  groupId: string,
  messageId: string,
  action: 'delete' | 'pin' | 'unpin',
  by: 'admin' | 'moderator' = 'admin',
) {
  const ref = groupMessage(groupId, messageId)
  const pinsRef = groupPinsDoc(groupId)
  await runTransaction(db, async (tx) => {
    const [allowed, role, message, pins] = await Promise.all([
      by === 'moderator' ? tx.get(moderatorDoc(uid)).then((d) => d.exists()) : false,
      by === 'admin' ? tx.get(groupMember(groupId, uid)).then((d) => dataOf(d)?.role ?? null) : null,
      tx.get(ref),
      tx.get(pinsRef),
    ])
    const msg = dataOf(message)
    if (by === 'moderator') {
      // Pesan yang sudah dihapus admin boleh ditandai ulang sebagai keputusan moderator.
      if (!msg) throw new GroupError('not_found')
      if (!allowed) throw new GroupError('forbidden')
    } else {
      checkModeration(role, msg)
    }
    const pinned = action === 'pin'
    const ids = updatePins(dataOf(pins)?.ids ?? [], messageId, pinned)
    tx.set(pinsRef, { id: pinsRef.id, ids })
    tx.update(
      ref,
      action === 'delete'
        ? {
            deletedAt: serverTimestamp(),
            deletedBy: uid,
            deletedByRole: by,
            pinned: false,
            ...(msg?.type === 'text' ? { text: '' } : {}),
          }
        : { pinned },
    )
  })
}

export const firestoreGroupsService: GroupsService = {
  async listGroups(viewer, options = {}) {
    const pageSize = options.pageSize ?? DEFAULT_PAGE_SIZE
    const constraints = viewerConstraints(viewer)
    if (options.topic) constraints.push(where('topic', '==', options.topic))
    if (options.level) {
      constraints.push(
        options.level === 'mixed'
          ? where('targetLevel', '==', 'mixed')
          : where('targetLevel', 'in', [options.level, 'mixed']),
      )
    }
    constraints.push(orderBy('lastActivityAt', 'desc'))
    if (options.cursor) {
      const after = await getDoc(groupDoc(options.cursor))
      if (after.exists()) constraints.push(startAfter(after))
    }
    constraints.push(limit(pageSize))
    const groups = await docsOf(query(groupsCol(), ...constraints))
    return {
      groups: groups.filter((g) => canSeeGroup(viewer, g)),
      nextCursor: groups.length === pageSize ? groups[groups.length - 1].id : null,
    }
  },

  async listRecommendedGroups(viewer, interests) {
    // Firestore membatasi operator `in` sampai 30 nilai; minat profil maksimal 5.
    const topics = [...new Set(interests)].slice(0, 30)
    if (topics.length === 0) return []
    const groups = await docsOf(
      query(
        groupsCol(),
        ...viewerConstraints(viewer),
        where('topic', 'in', topics),
        orderBy('lastActivityAt', 'desc'),
        limit(10),
      ),
    )
    return groups.filter((g) => canSeeGroup(viewer, g) && g.memberCount < g.capacity)
  },

  async findSimilarGroups(viewer, topic, level) {
    const clean = topic.trim()
    if (!clean) return []
    // Jenjang dan batas 30 hari disaring di klien supaya cukup satu indeks (topic + lastActivityAt).
    const groups = await docsOf(
      query(
        groupsCol(),
        ...viewerConstraints(viewer),
        where('topic', '==', clean),
        orderBy('lastActivityAt', 'desc'),
        limit(20),
      ),
    )
    return pickSimilarGroups(
      groups.filter((g) => canSeeGroup(viewer, g)),
      clean,
      level,
    )
  },

  async getGroup(groupId) {
    return dataOf(await getDoc(groupDoc(groupId)))
  },

  async createGroup(actor, data) {
    const ref = doc(groupsCol())
    await runTransaction(db, async (tx) => {
      const [quotaSnap, sanctionSnap] = await Promise.all([
        tx.get(groupCreateQuotaDoc(actor.uid)),
        tx.get(sanctionDoc(actor.uid)),
      ])
      const quota = dataOf(quotaSnap)
      // Jam perangkat hanya untuk cek awal; rules memeriksa ulang dengan request.time.
      const now = Date.now()
      const clean = checkNewGroup(actor, data, quota, dataOf(sanctionSnap), now)
      tx.set(ref, {
        ...clean,
        id: ref.id,
        ownerId: actor.uid,
        memberCount: 1,
        lastActivityAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      })
      tx.set(groupMember(ref.id, actor.uid), {
        ...memberFromActor(actor, 'owner'),
        id: actor.uid,
        joinedAt: serverTimestamp(),
      })
      tx.set(groupCreateQuotaDoc(actor.uid), { ...nextQuota(quota, now), id: actor.uid })
    })
    return ref.id
  },

  async joinPublicGroup(actor, groupId) {
    await runTransaction(db, async (tx) => {
      const [group, member, ban, sanction] = await Promise.all([
        tx.get(groupDoc(groupId)),
        tx.get(groupMember(groupId, actor.uid)),
        tx.get(groupBan(groupId, actor.uid)),
        tx.get(sanctionDoc(actor.uid)),
      ])
      const g = checkJoin(
        actor,
        {
          group: dataOf(group),
          isMember: member.exists(),
          isBanned: ban.exists(),
          sanction: dataOf(sanction),
          now: Date.now(),
        },
        'public',
      )
      tx.set(groupMember(groupId, actor.uid), {
        ...memberFromActor(actor, 'member'),
        id: actor.uid,
        joinedAt: serverTimestamp(),
      })
      tx.update(groupDoc(groupId), { memberCount: g.memberCount + 1 })
      markMemberChange(tx, groupId, actor.uid)
    })
  },

  async requestToJoin(actor, groupId, message) {
    const cleanMessage = checkJoinMessage(message)
    await runTransaction(db, async (tx) => {
      const [group, member, ban, sanction, request] = await Promise.all([
        tx.get(groupDoc(groupId)),
        tx.get(groupMember(groupId, actor.uid)),
        tx.get(groupBan(groupId, actor.uid)),
        tx.get(sanctionDoc(actor.uid)),
        tx.get(groupJoinRequest(groupId, actor.uid)),
      ])
      checkJoin(
        actor,
        {
          group: dataOf(group),
          isMember: member.exists(),
          isBanned: ban.exists(),
          sanction: dataOf(sanction),
          now: Date.now(),
        },
        'private',
      )
      if (dataOf(request)?.status === 'pending') return
      // TODO(Batch 5, A): kirim notifikasi "permintaan bergabung baru" ke pemilik dan admin grup.
      const { displayName, photoURL, accountMode } = memberFromActor(actor, 'member')
      tx.set(groupJoinRequest(groupId, actor.uid), {
        id: actor.uid,
        uid: actor.uid,
        displayName,
        photoURL,
        accountMode,
        message: cleanMessage,
        status: 'pending',
        createdAt: serverTimestamp(),
      })
    })
  },

  async cancelJoinRequest(actor, groupId) {
    await runTransaction(db, async (tx) => {
      const ref = groupJoinRequest(groupId, actor.uid)
      const request = dataOf(await tx.get(ref))
      if (request?.status !== 'pending') throw new GroupError('request_not_found')
      tx.delete(ref)
    })
  },

  async acceptJoinRequest(actor, groupId, uid) {
    await runTransaction(db, async (tx) => {
      const [group, me, target, ban, request] = await Promise.all([
        tx.get(groupDoc(groupId)),
        tx.get(groupMember(groupId, actor.uid)),
        tx.get(groupMember(groupId, uid)),
        tx.get(groupBan(groupId, uid)),
        tx.get(groupJoinRequest(groupId, uid)),
      ])
      const g = dataOf(group)
      const req = dataOf(request)
      checkAccept(dataOf(me)?.role ?? null, g, req, {
        isMember: target.exists(),
        isBanned: ban.exists(),
      })
      if (!g || !req) return
      tx.set(groupMember(groupId, uid), {
        id: uid,
        uid,
        role: 'member',
        displayName: req.displayName,
        photoURL: req.photoURL,
        accountMode: req.accountMode,
        joinedAt: serverTimestamp(),
      })
      tx.update(groupDoc(groupId), { memberCount: g.memberCount + 1 })
      markMemberChange(tx, groupId, uid)
      tx.update(groupJoinRequest(groupId, uid), {
        status: 'approved',
        decidedBy: actor.uid,
        decidedAt: serverTimestamp(),
      })
    })
  },

  async rejectJoinRequest(actor, groupId, uid) {
    await runTransaction(db, async (tx) => {
      const [me, request] = await Promise.all([
        tx.get(groupMember(groupId, actor.uid)),
        tx.get(groupJoinRequest(groupId, uid)),
      ])
      checkManage(dataOf(me)?.role ?? null)
      if (dataOf(request)?.status !== 'pending') throw new GroupError('request_not_found')
      tx.update(groupJoinRequest(groupId, uid), {
        status: 'rejected',
        decidedBy: actor.uid,
        decidedAt: serverTimestamp(),
      })
    })
  },

  async leaveGroup(actor, groupId) {
    await runTransaction(db, async (tx) => {
      const [group, me] = await Promise.all([
        tx.get(groupDoc(groupId)),
        tx.get(groupMember(groupId, actor.uid)),
      ])
      const g = dataOf(group)
      if (!g) throw new GroupError('not_found')
      checkLeave(dataOf(me))
      tx.delete(groupMember(groupId, actor.uid))
      tx.update(groupDoc(groupId), { memberCount: Math.max(0, g.memberCount - 1) })
      markMemberChange(tx, groupId, actor.uid)
    })
  },

  async removeMember(actor, groupId, uid, options = {}) {
    await runTransaction(db, async (tx) => {
      const [group, me, target] = await Promise.all([
        tx.get(groupDoc(groupId)),
        tx.get(groupMember(groupId, actor.uid)),
        tx.get(groupMember(groupId, uid)),
      ])
      const g = dataOf(group)
      if (!g) throw new GroupError('not_found')
      checkRemove(dataOf(me)?.role ?? null, dataOf(target))
      tx.delete(groupMember(groupId, uid))
      tx.update(groupDoc(groupId), { memberCount: Math.max(0, g.memberCount - 1) })
      markMemberChange(tx, groupId, uid)
      if (options.ban) {
        tx.set(groupBan(groupId, uid), {
          id: uid,
          uid,
          bannedBy: actor.uid,
          displayName: dataOf(target)?.displayName,
          photoURL: dataOf(target)?.photoURL,
          createdAt: serverTimestamp(),
        })
      }
    })
  },

  async setMemberRole(actor, groupId, uid, role) {
    await runTransaction(db, async (tx) => {
      const [me, target] = await Promise.all([
        tx.get(groupMember(groupId, actor.uid)),
        tx.get(groupMember(groupId, uid)),
      ])
      checkChangeRole(dataOf(me)?.role ?? null, dataOf(target))
      tx.update(groupMember(groupId, uid), { role })
    })
  },

  async transferOwnership(actor, groupId, uid) {
    await runTransaction(db, async (tx) => {
      const [me, target] = await Promise.all([
        tx.get(groupMember(groupId, actor.uid)),
        tx.get(groupMember(groupId, uid)),
      ])
      checkTransfer(dataOf(me)?.role ?? null, actor.uid, uid, dataOf(target))
      tx.update(groupMember(groupId, actor.uid), { role: 'admin' })
      tx.update(groupMember(groupId, uid), { role: 'owner' })
      tx.update(groupDoc(groupId), { ownerId: uid })
    })
  },

  async revokeBan(actor, groupId, uid) {
    await runTransaction(db, async (tx) => {
      const me = await tx.get(groupMember(groupId, actor.uid))
      checkManage(dataOf(me)?.role ?? null)
      tx.delete(groupBan(groupId, uid))
    })
  },

  async updateGroupSettings(actor, groupId, partial, note) {
    await runTransaction(db, async (tx) => {
      const [group, me] = await Promise.all([
        tx.get(groupDoc(groupId)),
        tx.get(groupMember(groupId, actor.uid)),
      ])
      const clean = checkSettings(dataOf(me)?.role ?? null, dataOf(group), partial)
      const text = cleanNote(note)
      if (text !== undefined) {
        const ref = groupNoteDoc(groupId)
        if (text)
          tx.set(ref, { id: ref.id, text, updatedBy: actor.uid, updatedAt: serverTimestamp() })
        else tx.delete(ref)
      }
      if (Object.keys(clean).length > 0) tx.update(groupDoc(groupId), clean)
    })
  },

  async sendMessage(actor, groupId, text, context) {
    // Chat sudah mengamati anggota dan sanksi. Hindari pembacaan jaringan saat offline.
    const [me, sanction] = context
      ? ([context.member, context.sanction] as const)
      : await Promise.all([
          getDoc(groupMember(groupId, actor.uid)).then(dataOf),
          getDoc(sanctionDoc(actor.uid)).then(dataOf),
        ])
    if (!me || me.uid !== actor.uid) throw new GroupError('not_member')
    const clean = checkSend(me, sanction, text, Date.now())
    const ref = context ? groupMessage(groupId, context.id) : doc(groupMessages(groupId))
    const batch = writeBatch(db)
    batch.set(ref, {
      id: ref.id,
      type: 'text',
      senderId: actor.uid,
      senderDisplayName: me.displayName,
      senderPhotoURL: me.photoURL,
      text: clean,
      audience: 'all',
      createdAt: serverTimestamp(),
    })
    batch.update(groupDoc(groupId), { lastActivityAt: serverTimestamp() })
    await batch.commit()
    return ref.id
  },

  deleteMessage: (actor, groupId, messageId) => moderate(actor.uid, groupId, messageId, 'delete'),
  setPinned: (actor, groupId, messageId, pinned) =>
    moderate(actor.uid, groupId, messageId, pinned ? 'pin' : 'unpin'),

  async getMessageContext(groupId, messageId, before, after) {
    const target = dataOf(await getDoc(groupMessage(groupId, messageId)))
    if (!target) return []
    const ordered = [orderBy('createdAt'), orderBy(documentId())] as const
    const [older, newer] = await Promise.all([
      before > 0
        ? docsOf(
            query(
              groupMessages(groupId),
              ...ordered,
              endBefore(target.createdAt, target.id),
              limitToLast(before),
            ),
          )
        : [],
      after > 0
        ? docsOf(
            query(
              groupMessages(groupId),
              ...ordered,
              startAfter(target.createdAt, target.id),
              limit(after),
            ),
          )
        : [],
    ])
    return [...older, target, ...newer]
  },

  moderatorDeleteMessage: (moderatorUid, groupId, messageId) =>
    moderate(moderatorUid, groupId, messageId, 'delete', 'moderator'),

  watchGroup: (groupId, next, onError) => watchDoc(groupDoc(groupId), next, onError),

  watchMembers: (groupId, next, onError) =>
    watchQuery(query(groupMembers(groupId), orderBy('joinedAt')), next, onError),

  watchMember: (groupId, uid, next, onError) => watchDoc(groupMember(groupId, uid), next, onError),

  watchJoinRequest: (groupId, uid, next, onError) =>
    watchDoc(groupJoinRequest(groupId, uid), next, onError),

  watchCreateBlockers: (uid, next, onError) => {
    let quota: CreateBlockers['quota'] | undefined
    let sanction: CreateBlockers['sanction'] | undefined
    const emit = () => {
      if (quota !== undefined && sanction !== undefined) next({ quota, sanction })
    }
    const stopQuota = watchDoc(
      groupCreateQuotaDoc(uid),
      (value) => {
        quota = value
        emit()
      },
      onError,
    )
    const stopSanction = watchDoc(
      sanctionDoc(uid),
      (value) => {
        sanction = value
        emit()
      },
      onError,
    )
    return () => {
      stopQuota()
      stopSanction()
    }
  },

  watchJoinBlockers: (groupId, uid, next, onError) => {
    let isBanned: boolean | undefined
    let sanction: JoinBlockers['sanction'] | undefined
    const emit = () => {
      if (isBanned !== undefined && sanction !== undefined) next({ isBanned, sanction })
    }
    const stopBan = watchDoc(
      groupBan(groupId, uid),
      (ban) => {
        isBanned = ban !== null
        emit()
      },
      onError,
    )
    const stopSanction = watchDoc(
      sanctionDoc(uid),
      (value) => {
        sanction = value
        emit()
      },
      onError,
    )
    return () => {
      stopBan()
      stopSanction()
    }
  },

  watchPendingJoinRequests: (groupId, next, onError) =>
    watchQuery(
      query(groupJoinRequests(groupId), where('status', '==', 'pending'), orderBy('createdAt')),
      next,
      onError,
    ),

  watchMyMemberships: (uid, next, onError) =>
    onSnapshot(
      membershipsOf(uid),
      (snap) =>
        next(
          snap.docs.flatMap((d): Membership[] => {
            const groupId = d.ref.parent.parent?.id
            return groupId ? [{ groupId, member: d.data() }] : []
          }),
        ),
      onError,
    ),

  watchNote: (id, next, error) => watchDoc(groupNoteDoc(id), next, error),
  watchBans: (id, next, error) =>
    watchQuery(query(groupBans(id), orderBy('createdAt', 'desc')), next, error),
  watchPins: (id, mode, next, error) =>
    watchQuery(
      query(
        groupMessages(id),
        where('audience', 'in', ['all', mode]),
        where('pinned', '==', true),
        limit(3),
      ),
      next,
      error,
    ),
  watchMessages: (id, options, next, error) =>
    onSnapshot(
      chatQuery(id, options),
      { includeMetadataChanges: true },
      (snap) =>
        next(
          snap.docs.map((d) => ({
            ...d.data({ serverTimestamps: 'estimate' }),
            pending: d.metadata.hasPendingWrites,
          })),
        ),
      error,
    ),
}
