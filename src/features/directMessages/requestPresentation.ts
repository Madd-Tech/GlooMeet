import { formatJam, formatTanggal } from '../../lib/date'
import { validateRequestReason } from '../messaging/messagingRules'
import type { getChatRequestEligibility } from './service'

export type Eligibility = Awaited<ReturnType<typeof getChatRequestEligibility>>
export const reasonLimit = 120
export const inboxPath = '/pesan?tab=permintaan'
export const sentPath = inboxPath + '&arah=terkirim'
export function requestPath(uid: string, group?: string) {
  return (
    '/pesan/permintaan/' +
    encodeURIComponent(uid) +
    (group ? '?grup=' + encodeURIComponent(group) : '')
  )
}

/** Batas formulir prototipe lebih pendek daripada kontrak layanan Batch 5.1. */
export function checkReason(text: string) {
  const length = Array.from(text.normalize('NFKC').trim()).length
  const error = validateRequestReason(text)
  if (length < 10 || length > reasonLimit) return 'Tulis alasan sepanjang 10–120 karakter.'
  return error
}

export function requestNotice(status: Eligibility['status'], retryAt: Date | null) {
  const when = retryAt
    ? ' Coba lagi pada ' + formatTanggal(retryAt) + ' pukul ' + formatJam(retryAt) + ' WIB.'
    : ''
  const messages = {
    ok: '',
    self: 'Kamu tidak bisa mengirim permintaan ke diri sendiri.',
    limited_mode: 'Verifikasi email untuk mengirim permintaan chat.',
    adult_student: 'Akun dewasa dan akun pelajar tidak bisa saling chat pribadi.',
    sanctioned: 'Kamu belum bisa mengirim permintaan selama pembatasan akun berlaku.',
    blocked: 'Permintaan chat ke anggota ini tidak tersedia.',
    no_shared_group: 'Kamu harus berada di grup yang sama dengan penerima.',
    already_chatting: 'Chat pribadi kalian sudah terbuka.',
    pending_exists: 'Permintaanmu masih menunggu jawaban.',
    incoming_pending: 'Anggota ini sudah mengirim permintaan chat kepadamu.',
    cooldown: 'Kamu bisa mengirim permintaan lagi 7 hari setelah penolakan.' + when,
    quota: 'Kuota 5 permintaan hari ini sudah habis.' + when,
  }
  return messages[status]
}
