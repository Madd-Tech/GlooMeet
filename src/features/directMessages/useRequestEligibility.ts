import { useMemo, useState } from 'react'
import { useData, useMessagingUid } from '../messaging/useMessaging'
import type { Subscribe } from '../groups/useWatch'
import { now } from '../sessions/clock'
import { getChatRequestEligibility } from './service'
import type { Eligibility } from './requestPresentation'

/** Hasil lama diabaikan saat penerima atau akun berganti. Segarkan saat kembali ke tab. */
export function useRequestEligibility(other: string) {
  const uid = useMessagingUid()
  const [revision, refresh] = useState(0)
  const source = useMemo<Subscribe<Eligibility | null> | null>(
    () =>
      !uid || !other
        ? null
        : (next, error) => {
            let version = revision
            let timer: number | undefined
            function load() {
              window.clearTimeout(timer)
              const current = ++version
              getChatRequestEligibility(other).then(
                (result) => {
                  if (current !== version) return
                  next(result)
                  if (result.retryAt)
                    timer = window.setTimeout(
                      load,
                      Math.max(1000, result.retryAt.getTime() - now() + 100),
                    )
                },
                (e) => {
                  if (current === version) error(e)
                },
              )
            }
            load()
            window.addEventListener('focus', load)
            return () => {
              window.clearTimeout(timer)
              version++
              window.removeEventListener('focus', load)
            }
          },
    [uid, other, revision],
  )
  return { ...useData(source, null), refresh: () => refresh((n) => n + 1) }
}
