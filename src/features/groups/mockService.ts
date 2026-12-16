import { Timestamp } from 'firebase/firestore'
import type { GroupCreateQuota, Sanction, TextMessage } from '../../types'
import { GroupError } from './groupErrors'
import { cleanNote } from './groupSettings'
import { MESSAGE_PAGE_SIZE } from './types'
import { compareMessages } from './chat/messageGrouping'
import { canSeeGroup, nextQuota, pickSimilarGroups, type GroupViewer } from './groupRules'
import { createMockDataset, type MockDataset } from './mockData'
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
import type {
  GroupDoc,
  GroupJoinRequestDoc,
  GroupMemberDoc,
  GroupsService,
  Membership,
  MessageDoc,
  OnError,
} from './types'

const DEFAULT_PAGE_SIZE = 20

export interface MockServiceOptions {
  /** Data awal. Default: `createMockDataset()`. */
  data?: MockDataset
  /** Jeda tiruan untuk aksi dan bacaan sekali, dalam ms. Default 150; pakai 0 di test. */
  latencyMs?: number
  /** Jam yang dipakai untuk timestamp baru. Default `Date.now`. */
  now?: () => number
  /**
   * Sumber sanksi dan moderator dari store dummy moderasi, supaya sanksi dari halaman
   * moderator langsung berlaku di chat. Default: `data.sanctions`, tanpa moderator.
   */
  moderation?: MockModerationSource
}

/** Bagian store dummy moderasi yang dibaca service grup. */
export interface MockModerationSource {
  sanctionOf(uid: string): Sanction | null
  isModerator(uid: string): boolean
  /** Dipanggil setiap store berubah. Mengembalikan fungsi berhenti. */
  subscribe(listener: () => void): () => void
}

/**
 * Implementasi `GroupsService` di memori untuk mode dummy. Perilakunya mengikuti
 * versi Firestore (pengecekan lewat `serviceGuards`), dan setiap perubahan langsung
 * dikirim ke semua listener `watch*` seperti `onSnapshot`.
 */
export function createMockGroupsService(options: MockServiceOptions = {}): GroupsService {
  const data = options.data ?? createMockDataset()
  const latency = options.latencyMs ?? 150
  const clock = options.now ?? Date.now
  const quotas = new Map<string, GroupCreateQuota>()
  const listeners = new Set<() => void>()
  let nextId = 1

  const wait = () =>
    latency > 0 ? new Promise<void>((r) => setTimeout(r, latency)) : Promise.resolve()
  const stamp = () => Timestamp.fromMillis(clock())

  const membersOf = (groupId: string) => (data.members[groupId] ??= [])
  const requestsOf = (groupId: string) => (data.joinRequests[groupId] ??= [])
  const messagesOf = (groupId: string) => (data.messages[groupId] ??= [])
  const bansOf = (groupId: string) => (data.bans[groupId] ??= [])
  const isBanned = (groupId: string, uid: string) => bansOf(groupId).some((ban) => ban.uid === uid)
  const findGroup = (groupId: string) => data.groups.find((g) => g.id === groupId) ?? null
  const findMember = (groupId: string, uid: string) =>
    membersOf(groupId).find((m) => m.uid === uid) ?? null
  const findRequest = (groupId: string, uid: string) =>
    requestsOf(groupId).find((r) => r.uid === uid) ?? null
  const roleOf = (groupId: string, uid: string) => findMember(groupId, uid)?.role ?? null
  const moderation = options.moderation
  const sanctionOf = (uid: string): Sanction | null =>
    moderation ? moderation.sanctionOf(uid) : (data.sanctions[uid] ?? null)

  /** Ganti dokumen dengan salinan baru supaya React melihat perubahan referensi. */
  function patchGroup(groupId: string, patch: Partial<GroupDoc>) {
    data.groups = data.groups.map((g) => (g.id === groupId ? { ...g, ...patch } : g))
  }
  function patchMember(groupId: string, uid: string, patch: Partial<GroupMemberDoc>) {
    data.members[groupId] = membersOf(groupId).map((m) => (m.uid === uid ? { ...m, ...patch } : m))
  }
  function patchRequest(groupId: string, uid: string, patch: Partial<GroupJoinRequestDoc>) {
    data.joinRequests[groupId] = requestsOf(groupId).map((r) =>
      r.uid === uid ? { ...r, ...patch } : r,
    )
  }
  function patchMessage(groupId: string, messageId: string, patch: Record<string, unknown>) {
    data.messages[groupId] = messagesOf(groupId).map((m) =>
      m.id === messageId ? ({ ...m, ...patch } as MessageDoc) : m,
    )
  }

  function emit() {
    for (const listener of [...listeners]) listener()
  }
  // Sanksi baru dari moderator langsung sampai ke watchJoinBlockers/watchCreateBlockers.
  moderation?.subscribe(emit)

  /** Mendaftarkan listener; nilai pertama dikirim asinkron seperti onSnapshot. */
  function watch<T>(read: () => T, next: (value: T) => void, onError?: OnError) {
    let active = true
    const run = () => {
      if (!active) return
      try {
        next(read())
      } catch (error) {
        onError?.(error instanceof Error ? error : new Error(String(error)))
      }
    }
    listeners.add(run)
    queueMicrotask(run)
    return () => {
      active = false
      listeners.delete(run)
    }
  }

  async function mutate<T>(fn: () => T): Promise<T> {
    await wait()
    const result = fn()
    emit()
    return result
  }

  const byActivityDesc = (a: GroupDoc, b: GroupDoc) =>
    b.lastActivityAt.toMillis() - a.lastActivityAt.toMillis()
  const visibleGroups = (viewer: GroupViewer) =>
    data.groups.filter((g) => canSeeGroup(viewer, g)).sort(byActivityDesc)

  return {
    async listGroups(viewer, opts = {}) {
      await wait()
      const pageSize = opts.pageSize ?? DEFAULT_PAGE_SIZE
      let list = visibleGroups(viewer)
      if (opts.topic) list = list.filter((g) => g.topic === opts.topic)
      if (opts.level) {
        list = list.filter((g) => g.targetLevel === opts.level || g.targetLevel === 'mixed')
      }
      const start = opts.cursor ? list.findIndex((g) => g.id === opts.cursor) + 1 : 0
      const page = list.slice(start, start + pageSize)
      return {
        groups: page,
        nextCursor: start + pageSize < list.length ? (page.at(-1)?.id ?? null) : null,
      }
    },

    async listRecommendedGroups(viewer, interests) {
      await wait()
      const topics = new Set(interests)
      return visibleGroups(viewer)
        .filter((g) => topics.has(g.topic) && g.memberCount < g.capacity)
        .slice(0, 10)
    },

    async findSimilarGroups(viewer, topic, level) {
      await wait()
      return pickSimilarGroups(visibleGroups(viewer), topic, level, clock())
    },

    async getGroup(groupId) {
      await wait()
      return findGroup(groupId)
    },

    createGroup: (actor, input) =>
      mutate(() => {
        const now = clock()
        const quota = quotas.get(actor.uid) ?? null
        const clean = checkNewGroup(actor, input, quota, sanctionOf(actor.uid), now)
        const id = `g-baru-${nextId++}`
        data.groups = [
          ...data.groups,
          {
            ...clean,
            id,
            ownerId: actor.uid,
            memberCount: 1,
            lastActivityAt: stamp(),
            createdAt: stamp(),
          },
        ]
        data.members[id] = [
          { ...memberFromActor(actor, 'owner'), id: actor.uid, joinedAt: stamp() },
        ]
        quotas.set(actor.uid, nextQuota(quota, now))
        return id
      }),

    joinPublicGroup: (actor, groupId) =>
      mutate(() => {
        const group = checkJoin(
          actor,
          {
            group: findGroup(groupId),
            isMember: findMember(groupId, actor.uid) !== null,
            isBanned: isBanned(groupId, actor.uid),
            sanction: sanctionOf(actor.uid),
            now: clock(),
          },
          'public',
        )
        data.members[groupId] = [
          ...membersOf(groupId),
          { ...memberFromActor(actor, 'member'), id: actor.uid, joinedAt: stamp() },
        ]
        patchGroup(groupId, { memberCount: group.memberCount + 1 })
      }),

    requestToJoin: (actor, groupId, message) =>
      mutate(() => {
        const cleanMessage = checkJoinMessage(message)
        checkJoin(
          actor,
          {
            group: findGroup(groupId),
            isMember: findMember(groupId, actor.uid) !== null,
            isBanned: isBanned(groupId, actor.uid),
            sanction: sanctionOf(actor.uid),
            now: clock(),
          },
          'private',
        )
        if (findRequest(groupId, actor.uid)?.status === 'pending') return
        // TODO(Batch 5, A): kirim notifikasi "permintaan bergabung baru" ke pemilik dan admin grup.
        const { displayName, photoURL, accountMode } = memberFromActor(actor, 'member')
        data.joinRequests[groupId] = [
          ...requestsOf(groupId).filter((r) => r.uid !== actor.uid),
          {
            id: actor.uid,
            uid: actor.uid,
            displayName,
            photoURL,
            accountMode,
            message: cleanMessage,
            status: 'pending',
            createdAt: stamp(),
          },
        ]
      }),

    cancelJoinRequest: (actor, groupId) =>
      mutate(() => {
        if (findRequest(groupId, actor.uid)?.status !== 'pending') {
          throw new GroupError('request_not_found')
        }
        data.joinRequests[groupId] = requestsOf(groupId).filter((r) => r.uid !== actor.uid)
      }),

    acceptJoinRequest: (actor, groupId, uid) =>
      mutate(() => {
        const group = findGroup(groupId)
        const request = findRequest(groupId, uid)
        checkAccept(roleOf(groupId, actor.uid), group, request, {
          isMember: findMember(groupId, uid) !== null,
          isBanned: isBanned(groupId, uid),
        })
        if (!group || !request) return
        data.members[groupId] = [
          ...membersOf(groupId),
          {
            id: uid,
            uid,
            role: 'member',
            displayName: request.displayName,
            photoURL: request.photoURL,
            accountMode: request.accountMode,
            joinedAt: stamp(),
          },
        ]
        patchGroup(groupId, { memberCount: group.memberCount + 1 })
        patchRequest(groupId, uid, { status: 'approved', decidedBy: actor.uid, decidedAt: stamp() })
      }),

    rejectJoinRequest: (actor, groupId, uid) =>
      mutate(() => {
        checkManage(roleOf(groupId, actor.uid))
        if (findRequest(groupId, uid)?.status !== 'pending')
          throw new GroupError('request_not_found')
        patchRequest(groupId, uid, { status: 'rejected', decidedBy: actor.uid, decidedAt: stamp() })
      }),

    leaveGroup: (actor, groupId) =>
      mutate(() => {
        const group = findGroup(groupId)
        if (!group) throw new GroupError('not_found')
        checkLeave(findMember(groupId, actor.uid))
        data.members[groupId] = membersOf(groupId).filter((m) => m.uid !== actor.uid)
        patchGroup(groupId, { memberCount: Math.max(0, group.memberCount - 1) })
      }),

    removeMember: (actor, groupId, uid, opts = {}) =>
      mutate(() => {
        const group = findGroup(groupId)
        if (!group) throw new GroupError('not_found')
        const target = findMember(groupId, uid)
        checkRemove(roleOf(groupId, actor.uid), target)
        data.members[groupId] = membersOf(groupId).filter((m) => m.uid !== uid)
        patchGroup(groupId, { memberCount: Math.max(0, group.memberCount - 1) })
        if (opts.ban && !isBanned(groupId, uid))
          data.bans[groupId] = [
            {
              uid,
              displayName: target?.displayName,
              photoURL: target?.photoURL,
              bannedBy: actor.uid,
              createdAt: stamp(),
            },
            ...bansOf(groupId),
          ]
      }),

    setMemberRole: (actor, groupId, uid, role) =>
      mutate(() => {
        checkChangeRole(roleOf(groupId, actor.uid), findMember(groupId, uid))
        patchMember(groupId, uid, { role })
      }),

    transferOwnership: (actor, groupId, uid) =>
      mutate(() => {
        checkTransfer(roleOf(groupId, actor.uid), actor.uid, uid, findMember(groupId, uid))
        patchMember(groupId, actor.uid, { role: 'admin' })
        patchMember(groupId, uid, { role: 'owner' })
        patchGroup(groupId, { ownerId: uid })
      }),

    revokeBan: (actor, groupId, uid) =>
      mutate(() => {
        checkManage(roleOf(groupId, actor.uid))
        data.bans[groupId] = bansOf(groupId).filter((ban) => ban.uid !== uid)
      }),

    updateGroupSettings: (actor, groupId, partial, note) =>
      mutate(() => {
        const clean = checkSettings(roleOf(groupId, actor.uid), findGroup(groupId), partial)
        const text = cleanNote(note)
        if (text) data.notes[groupId] = { text, updatedBy: actor.uid, updatedAt: stamp() }
        else if (text === '') delete data.notes[groupId]
        if (Object.keys(clean).length > 0) patchGroup(groupId, clean)
      }),

    sendMessage: (actor, groupId, text, context) =>
      mutate(() => {
        const clean = checkSend(
          findMember(groupId, actor.uid),
          sanctionOf(actor.uid),
          text,
          clock(),
        )
        const member = findMember(groupId, actor.uid)
        const id = context?.id ?? `${groupId}-baru-${nextId++}`
        if (messagesOf(groupId).some((m) => m.id === id)) return id
        const message: TextMessage = {
          id,
          senderDisplayName: member?.displayName,
          senderPhotoURL: member?.photoURL,
          type: 'text',
          senderId: actor.uid,
          text: clean,
          audience: 'all',
          createdAt: stamp(),
        }
        data.messages[groupId] = [...messagesOf(groupId), message]
        patchGroup(groupId, { lastActivityAt: stamp() })
        return message.id
      }),

    deleteMessage: (actor, groupId, messageId) =>
      mutate(() => {
        const message = messagesOf(groupId).find((m) => m.id === messageId) ?? null
        checkModeration(roleOf(groupId, actor.uid), message)
        patchMessage(groupId, messageId, {
          pinned: false,
          deletedAt: stamp(),
          deletedBy: actor.uid,
          ...(message?.type === 'text' ? { text: '' } : {}),
        })
      }),

    setPinned: (actor, groupId, messageId, pinned) =>
      mutate(() => {
        const message = messagesOf(groupId).find((m) => m.id === messageId) ?? null
        checkModeration(roleOf(groupId, actor.uid), message)
        updatePins(
          messagesOf(groupId)
            .filter((m) => m.pinned)
            .map((m) => m.id),
          messageId,
          pinned,
        )
        patchMessage(groupId, messageId, { pinned })
      }),

    async getMessageContext(groupId, messageId, before, after) {
      await wait()
      const sorted = [...messagesOf(groupId)].sort(compareMessages)
      const index = sorted.findIndex((m) => m.id === messageId)
      if (index < 0) return []
      return sorted.slice(Math.max(0, index - before), index + after + 1)
    },

    moderatorDeleteMessage: (moderatorUid, groupId, messageId) =>
      mutate(() => {
        const message = messagesOf(groupId).find((m) => m.id === messageId)
        if (!message) throw new GroupError('not_found')
        if (!moderation?.isModerator(moderatorUid)) throw new GroupError('forbidden')
        patchMessage(groupId, messageId, {
          pinned: false,
          deletedAt: stamp(),
          deletedBy: moderatorUid,
          deletedByRole: 'moderator',
          ...(message.type === 'text' ? { text: '' } : {}),
        })
      }),

    watchGroup: (groupId, next, onError) => watch(() => findGroup(groupId), next, onError),

    watchMembers: (groupId, next, onError) =>
      watch(
        () => [...membersOf(groupId)].sort((a, b) => a.joinedAt.toMillis() - b.joinedAt.toMillis()),
        next,
        onError,
      ),

    watchMember: (groupId, uid, next, onError) =>
      watch(() => findMember(groupId, uid), next, onError),

    watchJoinRequest: (groupId, uid, next, onError) =>
      watch(() => findRequest(groupId, uid), next, onError),

    watchCreateBlockers: (uid, next, onError) =>
      watch(() => ({ quota: quotas.get(uid) ?? null, sanction: sanctionOf(uid) }), next, onError),

    watchJoinBlockers: (groupId, uid, next, onError) =>
      watch(() => ({ isBanned: isBanned(groupId, uid), sanction: sanctionOf(uid) }), next, onError),

    watchPendingJoinRequests: (groupId, next, onError) =>
      watch(() => requestsOf(groupId).filter((r) => r.status === 'pending'), next, onError),

    watchMyMemberships: (uid, next, onError) =>
      watch(
        () =>
          Object.entries(data.members).flatMap(([groupId, list]): Membership[] => {
            const member = list.find((m) => m.uid === uid)
            return member ? [{ groupId, member }] : []
          }),
        next,
        onError,
      ),

    watchNote: (groupId, next, error) => watch(() => data.notes[groupId] ?? null, next, error),
    watchBans: (id, next, error) => watch(() => bansOf(id), next, error),
    watchPins: (id, mode, next, error) =>
      watch(
        () =>
          messagesOf(id).filter(
            (m) => m.pinned && !m.deletedAt && (m.audience === 'all' || m.audience === mode),
          ),
        next,
        error,
      ),
    watchMessages: (id, { mode, before }, next, error) =>
      watch(
        () =>
          messagesOf(id)
            .filter(
              (m) =>
                (m.audience === 'all' || m.audience === mode) &&
                (!before || compareMessages(m, before) < 0),
            )
            .sort(compareMessages)
            .slice(-MESSAGE_PAGE_SIZE),
        next,
        error,
      ),
  }
}
