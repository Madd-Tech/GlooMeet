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
  updateDoc,
  where,
  writeBatch,
  type DocumentReference,
  type DocumentSnapshot,
  type Query,
  type QueryConstraint,
} from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { converter } from '../../lib/firestore/converter'
import {
  COLLECTIONS,
  groupBan,
  groupCreateQuotaDoc,
  groupDoc,
  groupJoinRequest,
  groupJoinRequests,
  groupMember,
  groupMembers,
  groupMessage,
  groupMessages,
  groupsCol,
  sanctionDoc,
} from '../../lib/firestore/paths'
import type { GroupMember, Message } from '../../types'
import { GroupError } from './groupErrors'
import { canSeeGroup, nextQuota, pickSimilarGroups, type GroupViewer } from './groupRules'
import {
  checkAccept,
  checkChangeRole,
  checkDelete,
  checkJoin,
  checkJoinMessage,
  checkLeave,
  checkManage,
  checkNewGroup,
  checkPin,
  checkRemove,
  checkSend,
  checkSettings,
  checkTransfer,
  memberFromActor,
} from './serviceGuards'
import type {
  CreateBlockers,
  GroupsService,
  JoinBlockers,
  Membership,
  MessageDoc,
  OnError,
} from './types'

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
      if (options.ban) {
        tx.set(groupBan(groupId, uid), {
          id: uid,
          uid,
          bannedBy: actor.uid,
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

  async updateGroupSettings(actor, groupId, partial) {
    await runTransaction(db, async (tx) => {
      const [group, me] = await Promise.all([
        tx.get(groupDoc(groupId)),
        tx.get(groupMember(groupId, actor.uid)),
      ])
      const clean = checkSettings(dataOf(me)?.role ?? null, dataOf(group), partial)
      if (Object.keys(clean).length > 0) tx.update(groupDoc(groupId), clean)
    })
  },

  async sendMessage(actor, groupId, text) {
    const [me, sanction] = await Promise.all([
      getDoc(groupMember(groupId, actor.uid)),
      getDoc(sanctionDoc(actor.uid)),
    ])
    const clean = checkSend(dataOf(me), dataOf(sanction), text, Date.now())
    const ref = doc(groupMessages(groupId))
    const batch = writeBatch(db)
    batch.set(ref, {
      id: ref.id,
      type: 'text',
      senderId: actor.uid,
      text: clean,
      audience: 'all',
      createdAt: serverTimestamp(),
    } as unknown as Message)
    batch.update(groupDoc(groupId), { lastActivityAt: serverTimestamp() })
    await batch.commit()
    return ref.id
  },

  async deleteMessage(actor, groupId, messageId) {
    const [me, message] = await Promise.all([
      getDoc(groupMember(groupId, actor.uid)),
      getDoc(groupMessage(groupId, messageId)),
    ])
    const msg = dataOf(message)
    checkDelete(actor.uid, dataOf(me)?.role ?? null, msg)
    await updateDoc(groupMessage(groupId, messageId), {
      deletedAt: serverTimestamp(),
      deletedBy: actor.uid,
      // Isi pesan teks dikosongkan; laporan menyimpan salinannya sendiri (ReportEvidence).
      ...(msg?.type === 'text' ? { text: '' } : {}),
    })
  },

  async setPinned(actor, groupId, messageId, pinned) {
    const [me, message] = await Promise.all([
      getDoc(groupMember(groupId, actor.uid)),
      getDoc(groupMessage(groupId, messageId)),
    ])
    checkPin(dataOf(me)?.role ?? null, dataOf(message))
    await updateDoc(groupMessage(groupId, messageId), { pinned })
  },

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

  watchMessages: (groupId, count, next, onError) =>
    watchQuery(
      query(groupMessages(groupId), orderBy('createdAt', 'desc'), limit(count)),
      (messages: MessageDoc[]) => next([...messages].reverse()),
      onError,
    ),
}
