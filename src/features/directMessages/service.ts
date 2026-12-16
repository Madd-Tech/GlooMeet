import {
  chat,
  chatId,
  chatMessages,
  chatRequest,
  chatRequestQuota,
} from '../../lib/firestore/paths'
import { dayKey } from '../../lib/date'
import { canDirectMessage } from '../../lib/accountRules'
import type { Chat, Group, GroupMember } from '../../types'
import { actor, newItem, store, type Unit } from '../messaging/store'
import { activeSanction } from '../groups/groupRules'
import { isMockAuth, mockStatus } from '../auth/mockUsers'
import {
  blocked,
  currentIdentity,
  groupAt,
  memberAt,
  memberships,
  restriction,
} from '../messaging/access'
import {
  DAILY_REQUEST_LIMIT,
  canSendChatRequest,
  canSendDirectMessage,
  remainingRequests,
  requestCooldownEndsAt,
  validateRequestReason,
} from '../messaging/messagingRules'
import { notify } from '../notifications/service'
import { now } from '../sessions/clock'

export interface ChatRequestEligibility {
  status: ReturnType<typeof canSendChatRequest>
  sharedGroups: Group[]
  origins: { group: Group; target: Pick<GroupMember, 'displayName' | 'photoURL' | 'role'> }[]
  remaining: number
  retryAt: Date | null
}

type Reader = Pick<Unit, 'read'>
async function shared(reader: Reader, uid: string, other: string, ids: string[]) {
  const pairs = await Promise.all(
    ids.map(async (id) => {
      const sender = await memberAt(reader, id, uid)
      if (!sender) return
      const target = await memberAt(reader, id, other)
      if (!target) return
      const group = await groupAt(reader, id)
      if (group) return { group, sender, target }
    }),
  )
  return pairs.filter((x) => x !== undefined)
}
async function assess(
  reader: Reader,
  uid: string,
  other: string,
  ids: string[],
  preferred?: string,
) {
  const [pairs, quota, outgoing, incoming, existing, sanction, denied] = await Promise.all([
    shared(reader, uid, other, ids),
    reader.read(chatRequestQuota(uid)),
    reader.read(chatRequest(uid, other)),
    reader.read(chatRequest(other, uid)),
    reader.read(chat(chatId(uid, other))),
    restriction(reader, uid),
    blocked(uid, other),
  ])
  const selected = preferred ? pairs.find((p) => p.group.id === preferred) : pairs[0]
  const time = now()
  const remaining = remainingRequests(quota, time)
  const groups = pairs.map((p) => p.group)
  const status = selected
    ? canSendChatRequest(selected.sender, selected.target, {
        sharedGroups: groups,
        quota,
        outgoing,
        incoming,
        chat: existing,
        sanction,
        blockedEitherWay: denied,
        now: time,
      })
    : 'no_shared_group'
  const cooldown = requestCooldownEndsAt(outgoing)
  const midnight = Date.parse(dayKey(time) + 'T00:00:00+07:00') + 86400000
  const retry = Math.max(cooldown ?? 0, remaining ? 0 : midnight)
  return {
    selected,
    time,
    eligibility: {
      status,
      sharedGroups: groups,
      origins: pairs.map(({ group, target: { displayName, photoURL, role } }) => ({
        group,
        target: { displayName, photoURL, role },
      })),
      remaining,
      retryAt: retry > time ? new Date(retry) : null,
    } satisfies ChatRequestEligibility,
  }
}

/** Untuk layar permintaan dan sarankanTemanBelajar. retryAt berupa Date atau null. */
export async function getChatRequestEligibility(
  toUid: string,
  { originGroupId }: { originGroupId?: string } = {},
): Promise<ChatRequestEligibility> {
  const empty = {
    sharedGroups: [],
    origins: [],
    remaining: 0,
    retryAt: null,
  }
  const user = currentIdentity()
  if (!user?.emailVerified || (isMockAuth && mockStatus() !== 'ready'))
    return { ...empty, status: 'limited_mode' as const }
  if (user.uid === toUid) return { ...empty, status: 'self' as const }
  const ids = (await memberships(user.uid)).map((m) => m.groupId)
  return (await assess(store, user.uid, toUid, ids, originGroupId)).eligibility
}

/** Kirim permintaan, kuota WIB dan notifikasi dalam satu transaksi. */
export async function sendChatRequest({
  toUid,
  originGroupId,
  reason,
}: {
  toUid: string
  originGroupId: string
  reason: string
}) {
  const uid = actor().uid
  if (uid === toUid) throw Error('Kamu tidak bisa mengirim permintaan ke diri sendiri.')
  const error = validateRequestReason(reason)
  if (error) throw Error(error)
  return store.atomic(async (tx) => {
    const { selected, time, eligibility } = await assess(
      tx,
      uid,
      toUid,
      [originGroupId],
      originGroupId,
    )
    if (!selected || eligibility.status !== 'ok')
      throw Error('Permintaan belum bisa dikirim.', { cause: eligibility.status })
    const ref = chatRequest(uid, toUid)
    const { sender, group } = selected
    tx.set(ref, {
      id: ref.id,
      fromUid: uid,
      toUid,
      fromDisplayName: sender.displayName,
      fromPhotoURL: sender.photoURL,
      originGroupId,
      originGroupName: group.name,
      reason: reason.trim(),
      createdAt: store.stamp(),
      status: 'pending',
    })
    tx.set(chatRequestQuota(uid), {
      id: uid,
      day: dayKey(time),
      count: DAILY_REQUEST_LIMIT - eligibility.remaining + 1,
    })
    await notify(
      toUid,
      { type: 'chat_request', ref: { requestId: ref.id, groupId: originGroupId } },
      tx,
    )
    return ref.id
  })
}

async function decide(other: string, decision: 'cancel' | 'accepted' | 'rejected') {
  const uid = actor().uid
  const ref = decision === 'cancel' ? chatRequest(uid, other) : chatRequest(other, uid)
  return store.atomic(async (tx) => {
    const request = await tx.read(ref)
    if (
      !request ||
      request.status !== 'pending' ||
      request.fromUid !== (decision === 'cancel' ? uid : other) ||
      request.toUid !== (decision === 'cancel' ? other : uid)
    )
      throw Error('Permintaan sudah tidak tersedia.')
    if (decision === 'cancel') {
      tx.delete(ref)
      return
    }
    const stamp = store.stamp()
    if (decision === 'rejected') {
      tx.set(ref, { ...request, status: decision, respondedAt: stamp })
      return
    }
    const id = chatId(uid, other)
    const [[pair], existing, denied, sanction] = await Promise.all([
      shared(tx, uid, other, [request.originGroupId]),
      tx.read(chat(id)),
      blocked(uid, other),
      restriction(tx, uid),
    ])
    if (
      !pair ||
      !canDirectMessage(pair.sender, pair.target) ||
      denied ||
      activeSanction(sanction, now())
    )
      throw Error('Permintaan ini tidak bisa diterima.')
    const me = pair.sender
    tx.set(ref, { ...request, status: decision, respondedAt: stamp })
    if (!existing) {
      const participantIds: Chat['participantIds'] = uid < other ? [uid, other] : [other, uid]
      tx.set(chat(id), {
        id,
        participantIds,
        participantInfo: {
          [uid]: { displayName: me.displayName, photoURL: me.photoURL },
          [other]: { displayName: request.fromDisplayName, photoURL: request.fromPhotoURL },
        },
        originGroupId: request.originGroupId,
        originGroupName: request.originGroupName,
        createdFromRequestId: ref.id,
        lastMessageAt: stamp,
        createdAt: stamp,
      })
    }
    await notify(
      other,
      { type: 'chat_request_accepted', ref: { requestId: ref.id, chatId: id } },
      tx,
    )
    return id
  })
}
/** Batalkan permintaan sendiri tanpa mengembalikan kuota. */
export async function cancelChatRequest(toUid: string) {
  await decide(toUid, 'cancel')
}
/** Terima permintaan masuk dan dapatkan id percakapan tunggal pasangan. */
export async function acceptChatRequest(fromUid: string) {
  return (await decide(fromUid, 'accepted'))!
}
/** Tolak tanpa memberi notifikasi ke pengirim. */
export async function rejectChatRequest(fromUid: string) {
  await decide(fromUid, 'rejected')
}

/** Kirim teks hanya sebagai peserta. Perbarui preview pada commit yang sama. */
export async function sendDirectMessage(id: string, value: string) {
  const uid = actor().uid
  const text = value.trim()
  if (!text || Array.from(text).length > 2000) throw Error('Isi pesan harus 1–2.000 karakter.')
  const message = newItem(chatMessages(id))
  return store.atomic(async (tx) => {
    const item = await tx.read(chat(id))
    const other = item?.participantIds.find((x) => x !== uid)
    if (!item || !other || !item.participantIds.includes(uid) || chatId(uid, other) !== id)
      throw Error('Kamu bukan peserta chat ini.')
    const [denied, sanction] = await Promise.all([blocked(uid, other), restriction(tx, uid)])
    const status = canSendDirectMessage(
      item,
      { uid },
      { blockedEitherWay: denied, sanction, now: now() },
    )
    if (status !== 'ok') throw Error('Pesan belum bisa dikirim.', { cause: status })
    const stamp = store.stamp()
    const info = item.participantInfo[uid]
    tx.set(message, {
      id: message.id,
      type: 'text',
      senderId: uid,
      senderDisplayName: info.displayName,
      senderPhotoURL: info.photoURL,
      text,
      audience: 'all',
      createdAt: stamp,
    })
    tx.set(chat(id), {
      ...item,
      lastMessageAt: stamp,
      lastSenderId: uid,
      lastMessagePreview: Array.from(text).slice(0, 120).join(''),
    })
    return message.id
  })
}
