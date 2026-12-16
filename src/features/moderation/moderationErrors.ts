export type ModerationErrorCode =
  | 'limited_mode'
  | 'sanctioned'
  | 'quota_exceeded'
  | 'note_too_long'
  | 'invalid_input'
  | 'self_target'
  | 'reason_required'
  | 'not_found'
  | 'forbidden'
  | 'closed'

/** Kesalahan dari service moderasi. Tampilkan lewat `moderationErrorMessage(error)`. */
export class ModerationError extends Error {
  readonly code: ModerationErrorCode

  constructor(code: ModerationErrorCode) {
    super(code)
    this.name = 'ModerationError'
    this.code = code
  }
}

const MESSAGES: Record<ModerationErrorCode, string> = {
  limited_mode: 'Verifikasi email dan lengkapi profilmu dulu.',
  sanctioned: 'Akunmu sedang dibatasi, jadi belum bisa melakukan ini.',
  quota_exceeded: 'Kamu sudah mengirim 10 laporan hari ini. Coba lagi besok.',
  note_too_long: 'Catatan maksimal 500 karakter.',
  invalid_input: 'Pilih alasan laporan dulu.',
  self_target: 'Kamu tidak bisa melaporkan atau memblok dirimu sendiri.',
  reason_required: 'Tulis alasan keputusanmu dulu.',
  not_found: 'Data tidak ditemukan. Mungkin sudah dihapus.',
  forbidden: 'Kamu tidak punya izin untuk melakukan ini.',
  closed: 'Laporan ini sudah selesai ditinjau.',
}

export function moderationErrorMessage(error: unknown): string {
  if (error instanceof ModerationError) return MESSAGES[error.code]
  return 'Terjadi kendala. Coba lagi sebentar lagi.'
}

export function isModerationError(
  error: unknown,
  code?: ModerationErrorCode,
): error is ModerationError {
  return error instanceof ModerationError && (code === undefined || error.code === code)
}
