import type { MessageAudience, Thread } from '../../types'
import { threadTitleFromText } from '../messaging/messagingRules'

/** Waktu generik menerima Timestamp atau sentinel dari SDK server maupun klien. */
export interface ThreadInput<T> {
  groupId: string
  rootMessageId: string
  rootCreatedAt: T
  kind: Thread['kind']
  createdBy: string
  audience: MessageAudience
  text: string
  title?: string
  contextMessageId?: string
}

/** Rapikan judul eksplisit dan validasi panjang menurut karakter Unicode. */
export function checkedTitle(value: string) {
  const title = value.trim().replace(/\s+/gu, ' ')
  const length = Array.from(title).length
  if (length < 3 || length > 80) throw new Error('Judul utas harus 3–80 karakter.')
  return title
}

/** Data siap tulis tanpa id. Pakai rootMessageId sebagai ID dokumen saat memakai Admin SDK. */
export function buildThreadDoc<T, U>(input: ThreadInput<T>, { now }: { now: U }) {
  const { groupId, rootMessageId, rootCreatedAt, kind, createdBy, audience, contextMessageId } =
    input
  if (!createdBy || createdBy === 'glooai' || !groupId || !rootMessageId)
    throw new Error('Identitas utas tidak lengkap.')
  if (contextMessageId && (kind !== 'glooai' || contextMessageId === rootMessageId))
    throw new Error('Pesan konteks tidak valid.')
  return {
    groupId,
    rootMessageId,
    rootCreatedAt,
    kind,
    createdBy,
    audience,
    ...(contextMessageId ? { contextMessageId } : {}),
    title: checkedTitle(input.title ?? threadTitleFromText(input.text)),
    status: 'active' as const,
    replyCount: 0,
    participantUids: [createdBy],
    followerUids: [createdBy],
    createdAt: now,
  }
}

/** Pertahankan urutan pengikut. Jangan mengeluarkan pengikut lama secara diam-diam. */
export function addFollower(uids: string[], uid: string) {
  if (uids.includes(uid)) return uids
  if (uids.length >= 100) throw new Error('Jumlah pengikut utas sudah mencapai 100.')
  return [...uids, uid]
}

/** Hitung dari snapshot transaksi terbaru agar penulis bersamaan tidak saling menimpa. */
export function buildReplyUpdate<T>(
  thread: Pick<Thread, 'replyCount' | 'participantUids' | 'followerUids' | 'status'>,
  reply: { id: string; senderId: string; text: string },
  { now }: { now: T },
) {
  if (thread.status !== 'active') throw new Error('Utas ini sudah selesai.')
  const { id, senderId, text } = reply
  const participants = thread.participantUids
  return {
    replyCount: thread.replyCount + 1,
    lastReplyAt: now,
    lastReplyMessageId: id,
    lastReplySenderId: senderId,
    lastReplyPreview: Array.from(text.trim().replace(/\s+/gu, ' ')).slice(0, 120).join(''),
    participantUids:
      participants.length < 20 && !participants.includes(senderId)
        ? [...participants, senderId]
        : participants,
    followerUids: addFollower(thread.followerUids, senderId),
  }
}
