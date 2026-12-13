/**
 * Validasi form auth. Setiap fungsi mengembalikan pesan error, atau `null` bila valid.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const PASSWORD_MIN_LENGTH = 8

export function validateEmail(value: string): string | null {
  const email = value.trim()
  if (!email) return 'Isi email dulu.'
  if (!EMAIL_RE.test(email)) return 'Format email belum benar, contoh: nama@gmail.com'
  return null
}

/** Aturan password baru: minimal 8 karakter, ada huruf dan angka. */
export function validateNewPassword(value: string): string | null {
  if (!value) return 'Isi password dulu.'
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Password minimal ${PASSWORD_MIN_LENGTH} karakter.`
  }
  if (!/\p{L}/u.test(value) || !/\p{N}/u.test(value)) {
    return 'Password harus berisi huruf dan angka.'
  }
  return null
}

/** Untuk Masuk: hanya wajib diisi, aturan kekuatan tidak dicek. */
export function validatePasswordFilled(value: string): string | null {
  return value ? null : 'Isi password dulu.'
}

export function validatePasswordConfirm(value: string, password: string): string | null {
  if (!value) return 'Ulangi password-mu.'
  if (value !== password) return 'Password belum sama.'
  return null
}

export function validateTermsAccepted(value: boolean): string | null {
  return value ? null : 'Centang dulu untuk menyetujui Syarat & Kebijakan Privasi.'
}
