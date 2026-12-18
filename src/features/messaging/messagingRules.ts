import type {
  AccountMode,
  Chat,
  ChatRequest,
  ChatRequestQuota,
  ReadMarker,
  Sanction,
  Session,
} from '../../types'
import { canDirectMessage } from '../../lib/accountRules'
import { dayKey } from '../../lib/date'
import type { Timestamp } from 'firebase/firestore'
import type { GroupRole, Message, Thread } from '../../types'
import { activeSanction, canSendMessage } from '../groups/groupRules'

/** Judul otomatis dari teks pesan, tanpa memecah emoji atau kata terakhir. */
export function threadTitleFromText(text: string) {
  const clean = text
    .replace(/@glooai\b/gi, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
  const chars = Array.from(clean)
  if (chars.length < 3) return 'Utas tanpa judul'
  if (chars.length <= 60) return clean
  const prefix = chars.slice(0, 60).join('')
  const title = chars[60] === ' ' ? prefix : prefix.replace(/\S+$/u, '').trimEnd()
  return Array.from(title).length >= 2 ? title + '…' : 'Utas tanpa judul'
}

type Access = Parameters<typeof canSendMessage>
/** Sumber diisi dari lokasi pesan. replyToId juga bisa ada pada pesan utama. */
export function canStartThread(
  message: Pick<Message, 'type' | 'deletedAt'> & { threadId?: string },
  ...access: Access
) {
  return (
    !message.deletedAt &&
    !message.threadId &&
    (message.type === 'text' || message.type === 'glooai') &&
    canSendMessage(...access)
  )
}
/** Hanya anggota yang masih bisa mengirim pesan dapat membalas utas aktif. */
export function canReplyInThread(thread: Pick<Thread, 'status'>, ...access: Access) {
  return thread.status === 'active' && canSendMessage(...access)
}
/** Pembuat yang masih menjadi anggota, admin dan pemilik bisa mengelola utas. */
export function canManageThread(
  thread: Pick<Thread, 'createdBy'>,
  viewerUid: string,
  role: GroupRole | null | undefined,
) {
  return !!role && (role === 'admin' || role === 'owner' || viewerUid === thread.createdBy)
}

export const DAILY_REQUEST_LIMIT = 5
type Person = { uid: string; accountMode: AccountMode; emailVerified?: boolean }
type Restriction = Pick<Sanction, 'level' | 'until'> | null
export interface RequestContext {
  sharedGroups: readonly { id: string }[]
  quota?: ChatRequestQuota
  outgoing?: ChatRequest
  incoming?: ChatRequest
  blockedEitherWay: boolean
  chat?: Chat
  sanction: Restriction
  now: number
}

/** Tujuh kali 24 jam sejak penolakan. Pembatalan tidak memulai masa tunggu. */
export function requestCooldownEndsAt(request?: Pick<ChatRequest, 'status' | 'respondedAt'>) {
  return request?.status === 'rejected' && request.respondedAt
    ? request.respondedAt.toMillis() + 7 * 86400000
    : null
}
/** Hitung ulang saat berganti hari kalender WIB. */
export function remainingRequests(quota: ChatRequestQuota | undefined, now: number) {
  return Math.max(0, DAILY_REQUEST_LIMIT - (quota?.day === dayKey(now) ? quota.count : 0))
}
/** Alasan pertama yang menghalangi permintaan. Periksa lagi saat transaksi. */
export function canSendChatRequest(sender: Person, target: Person, ctx: RequestContext) {
  if (sender.uid === target.uid) return 'self'
  if (sender.emailVerified === false) return 'limited_mode'
  if (activeSanction(ctx.sanction, ctx.now)) return 'sanctioned'
  if (!ctx.sharedGroups.length) return 'no_shared_group'
  if (!canDirectMessage(sender, target)) return 'adult_student'
  if (ctx.blockedEitherWay) return 'blocked'
  if (ctx.chat) return 'already_chatting'
  if (ctx.outgoing?.status === 'pending') return 'pending_exists'
  if (ctx.incoming?.status === 'pending') return 'incoming_pending'
  if ((requestCooldownEndsAt(ctx.outgoing) ?? 0) > ctx.now) return 'cooldown'
  if (!remainingRequests(ctx.quota, ctx.now)) return 'quota'
  return 'ok'
}

/** Kembalikan pesan kesalahan, atau null jika alasan valid. */
export function validateRequestReason(text: string) {
  const clean = text.normalize('NFKC').trim()
  const contact =
    /(?:https?:|www\.|[\p{L}\d-]+(?:\.[\p{L}\d-]+)*\.[\p{L}]{2,}\b|\S+@\S+|(?:\+?62|0)[\s().-]*8(?:[\s().-]*\d){6,})/iu
  if (contact.test(clean)) return 'Jangan sertakan link atau kontak pribadi di permintaan.'
  if (/[\r\n\u2028\u2029]/u.test(text) || /[.!?]+\s+\S/u.test(clean))
    return 'Tulis alasan dalam satu kalimat di satu baris.'
  const n = Array.from(clean).length
  return n < 10 || n > 150 ? 'Tulis alasan sepanjang 10–150 karakter.' : null
}

/** Batasi chat pribadi ke peserta yang boleh mengirim. */
export function canSendDirectMessage(
  chat: Pick<Chat, 'participantIds'>,
  viewer: Pick<Person, 'uid'>,
  ctx: { blockedEitherWay: boolean; sanction: Restriction; now?: number },
) {
  if (!chat.participantIds.includes(viewer.uid)) return 'not_participant'
  if (ctx.blockedEitherWay) return 'blocked'
  if (activeSanction(ctx.sanction, ctx.now)) return 'sanctioned'
  return 'ok'
}
/** Pesan sendiri dan percakapan kosong tidak menambah badge. */
export function isUnread(
  lastActivityAt: Timestamp | undefined,
  lastSenderId: string | undefined,
  marker: Pick<ReadMarker, 'lastReadAt'> | undefined,
  viewerUid: string,
) {
  return (
    !!lastActivityAt &&
    !!lastSenderId &&
    lastSenderId !== viewerUid &&
    (!marker || lastActivityAt.valueOf() > marker.lastReadAt.valueOf())
  )
}
/** Pengingat aktif pada rentang (0, 60 menit] sebelum sesi. */
export function sessionReminderDue(
  session: Pick<Session, 'status' | 'goingUids' | 'startAt'>,
  viewerUid: string,
  now: number,
) {
  const delta = session.startAt.toMillis() - now
  return (
    session.status === 'scheduled' &&
    session.goingUids.includes(viewerUid) &&
    delta > 0 &&
    delta <= 3600000
  )
}
