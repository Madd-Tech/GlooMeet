import type { GroupRole, Message, Thread } from '../../types'
import { canSendMessage } from '../groups/groupRules'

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
