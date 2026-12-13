/**
 * Jeda kirim ulang email (verifikasi, reset password). Waktu kirim terakhir
 * disimpan di sessionStorage supaya refresh tidak mereset hitungan. Bila
 * sessionStorage tidak tersedia, nilai disimpan di memori selama tab terbuka.
 */

export const COOLDOWN_SECONDS = 60

const PREFIX = 'gloomeet:emailSentAt:'
/** Event window saat jeda berubah, supaya hook di layar lain ikut membaca ulang. */
export const COOLDOWN_EVENT = 'gloomeet:cooldown'

const memory = new Map<string, number>()

export const cooldownKeys = {
  verifyEmail: (uid: string) => `verify:${uid}`,
  resetPassword: 'reset',
} as const

/** Sisa detik (dibulatkan ke atas), 0 bila jeda sudah lewat atau belum pernah kirim. */
export function cooldownRemaining(
  sentAt: number | null,
  now: number,
  seconds: number = COOLDOWN_SECONDS,
): number {
  if (sentAt === null) return 0
  const left = Math.ceil((sentAt + seconds * 1000 - now) / 1000)
  return Math.min(Math.max(left, 0), seconds)
}

export function readSentAt(key: string): number | null {
  try {
    const raw = window.sessionStorage.getItem(PREFIX + key)
    if (raw !== null) {
      const value = Number(raw)
      return Number.isFinite(value) ? value : null
    }
  } catch {
    // sessionStorage diblokir (mis. mode privat): pakai memori.
  }
  return memory.get(key) ?? null
}

function notify(key: string) {
  window.dispatchEvent(new CustomEvent<string>(COOLDOWN_EVENT, { detail: key }))
}

export function markSent(key: string, at: number = Date.now()): void {
  memory.set(key, at)
  try {
    window.sessionStorage.setItem(PREFIX + key, String(at))
  } catch {
    // Abaikan, nilai sudah ada di memori.
  }
  notify(key)
}

export function clearSent(key: string): void {
  memory.delete(key)
  try {
    window.sessionStorage.removeItem(PREFIX + key)
  } catch {
    // Abaikan.
  }
  notify(key)
}
