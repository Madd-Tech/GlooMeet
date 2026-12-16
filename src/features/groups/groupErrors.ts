import type { GroupErrorCode } from './types'

/**
 * Kesalahan dari service grup. Tampilkan ke user lewat `groupErrorMessage(error)`, atau
 * `joinErrorMessage(error)` untuk aksi bergabung. Semua layar memakai pemetaan di file ini.
 */
export class GroupError extends Error {
  readonly code: GroupErrorCode

  constructor(code: GroupErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code)
    this.name = 'GroupError'
    this.code = code
  }
}

const MESSAGES: Record<GroupErrorCode, string> = {
  full: 'Grup ini sudah penuh.',
  student_only: 'Grup ini khusus untuk akun pelajar.',
  limited_mode: 'Verifikasi email dan lengkapi profilmu dulu untuk bergabung.',
  banned: 'Kamu tidak bisa bergabung lagi ke grup ini.',
  sanctioned: 'Akunmu sedang dibatasi, jadi belum bisa bergabung ke grup.',
  already_member: 'Kamu sudah jadi anggota grup ini.',
  not_found: 'Grup tidak ditemukan.',
  not_member: 'Kamu bukan anggota grup ini.',
  forbidden: 'Kamu tidak punya izin untuk melakukan ini.',
  invalid_input: 'Ada isian yang belum sesuai. Cek lagi, ya.',
  invalid_capacity: 'Kapasitas harus 2–100 orang dan tidak kurang dari jumlah anggota.',
  note_too_long: 'Catatan grup maksimal 500 kata.',
  quota_exceeded: 'Kamu sudah membuat 3 grup hari ini. Coba lagi besok.',
  owner_must_transfer: 'Pindahkan kepemilikan grup ke anggota lain sebelum keluar.',
  request_not_found: 'Permintaan bergabung tidak ditemukan atau sudah diproses.',
  cannot_send: 'Kamu belum bisa mengirim pesan di grup ini.',
  pin_limit: 'Sudah ada 3 pesan yang disematkan. Lepas satu pin dulu.',
}

/** Pesan Bahasa Indonesia untuk kesalahan grup. Kesalahan lain → pesan umum. */
export function groupErrorMessage(error: unknown): string {
  if (error instanceof GroupError) return MESSAGES[error.code]
  return 'Terjadi kendala. Coba lagi sebentar lagi.'
}

/**
 * Pesan untuk aksi Gabung atau Minta bergabung. Tombol aksi sudah mengikuti
 * `canJoinGroup()`, jadi `full` di sini berarti kursi terakhir baru saja diambil
 * orang lain di antara layar dimuat dan tombol ditekan.
 */
export function joinErrorMessage(error: unknown): string {
  if (error instanceof GroupError && error.code === 'full') {
    return 'Grup baru saja penuh. Coba cari grup lain yang mirip, ya.'
  }
  return groupErrorMessage(error)
}

export function isGroupError(error: unknown, code?: GroupErrorCode): error is GroupError {
  return error instanceof GroupError && (code === undefined || error.code === code)
}
