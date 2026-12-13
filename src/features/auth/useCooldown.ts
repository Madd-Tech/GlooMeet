import { useCallback, useEffect, useState } from 'react'
import { COOLDOWN_EVENT, COOLDOWN_SECONDS, cooldownRemaining, markSent, readSentAt } from './cooldown'

/**
 * Hitung mundur sejak email terakhir dikirim, untuk tombol "Kirim ulang".
 * `start()` dipanggil setelah email berhasil dikirim.
 */
export function useCooldown(key: string, seconds: number = COOLDOWN_SECONDS) {
  const [sentAt, setSentAt] = useState(() => readSentAt(key))
  const [now, setNow] = useState(() => Date.now())
  const remaining = cooldownRemaining(sentAt, now, seconds)
  const active = remaining > 0

  // Ikuti perubahan dari tempat lain (mis. email verifikasi yang dikirim saat Daftar).
  useEffect(() => {
    function onChange(event: Event) {
      if ((event as CustomEvent<string>).detail !== key) return
      setSentAt(readSentAt(key))
      setNow(Date.now())
    }
    window.addEventListener(COOLDOWN_EVENT, onChange)
    return () => window.removeEventListener(COOLDOWN_EVENT, onChange)
  }, [key])

  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [active])

  const start = useCallback(() => markSent(key), [key])

  return { remaining, active, start }
}
