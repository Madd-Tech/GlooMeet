import { PASSWORD_MIN_LENGTH } from '../../features/auth/validation'

/** Hitung mundur "m:ss" untuk tombol kirim ulang, mis. 28 → "0:28". */
export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export interface PasswordCheck {
  label: string
  ok: boolean
}

/**
 * Daftar syarat password baru untuk ditampilkan saat mengetik (layar Daftar).
 * Hanya tampilan: keputusan valid/tidak tetap dari validateNewPassword, dan
 * test memastikan keduanya sepakat.
 */
export function passwordChecks(value: string): PasswordCheck[] {
  return [
    { label: `Minimal ${PASSWORD_MIN_LENGTH} karakter`, ok: value.length >= PASSWORD_MIN_LENGTH },
    { label: 'Ada huruf dan angka', ok: /\p{L}/u.test(value) && /\p{N}/u.test(value) },
  ]
}
