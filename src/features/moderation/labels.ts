import type { ReportCategory, ReportStatus, SanctionLevel } from '../../types'
import type { QueueFilter } from './moderationRules'

/** Label kategori laporan, sesuai urutan di sheet lapor. */
export const CATEGORY_LABELS: Record<ReportCategory, string> = {
  spam: 'Spam atau promosi',
  harassment: 'Kata kasar atau pelecehan',
  inappropriate: 'Konten tidak pantas',
  personal_data: 'Membagikan data pribadi',
  scam: 'Penipuan',
  student_contact: 'Ajakan kontak pribadi ke akun pelajar',
  other: 'Lainnya',
}

export const LEVEL_LABELS: Record<SanctionLevel, string> = {
  warning: 'Peringatan',
  mute_24h: 'Bisu 24 jam',
  suspend_7d: 'Suspend 7 hari',
  ban: 'Blokir permanen',
}

/** Dampak tiap tingkat, untuk moderator dan docs/moderator.md. */
export const LEVEL_DESCRIPTIONS: Record<SanctionLevel, string> = {
  warning: 'Tidak membatasi fitur. Terlapor melihat pemberitahuan peringatan.',
  mute_24h: 'Tidak bisa mengirim pesan, bergabung ke grup, atau membuat grup selama 24 jam.',
  suspend_7d: 'Tidak bisa mengirim pesan, bergabung ke grup, atau membuat grup selama 7 hari.',
  ban: 'Semua aksi tulis diblokir tanpa batas waktu. Akun hanya bisa membaca.',
}

export const QUEUE_LABELS: Record<QueueFilter, string> = {
  new: 'Baru',
  review: 'Ditinjau',
  done: 'Selesai',
}

export const STATUS_LABELS: Record<ReportStatus, string> = {
  open: 'Baru',
  in_review: 'Ditinjau',
  resolved: 'Selesai',
  dismissed: 'Ditolak',
}

/** Alasan sanksi yang terbaca oleh pengguna yang disanksi. Catatan moderator tidak ikut. */
export function publicSanctionReason(category: ReportCategory | undefined): string {
  return category
    ? `Melanggar pedoman komunitas: ${CATEGORY_LABELS[category].toLowerCase()}.`
    : 'Melanggar pedoman komunitas.'
}
