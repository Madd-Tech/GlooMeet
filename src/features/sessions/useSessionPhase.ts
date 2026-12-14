import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { toDate, type DateInput } from '../../lib/date'
import type { Session } from '../../types'
import { getSessionPhase, phaseBoundaries } from './sessionRules'
import * as clock from './clock'

/** Menjadwalkan pembaruan hanya pada batas berikutnya, termasuk setelah tab kembali aktif. */
export function useBoundary(boundaries: number[], offset = 0) {
  const read = useCallback(() => {
    const time = clock.now() + offset
    return boundaries.find((t) => t > time) ?? Infinity
  }, [boundaries, offset])
  const subscribe = useCallback(
    (notify: () => void) => {
      let timer: ReturnType<typeof setTimeout>
      function schedule() {
        clearTimeout(timer)
        const next = read()
        if (Number.isFinite(next))
          timer = setTimeout(
            refresh,
            Math.min(2147483647, Math.max(1, next - clock.now() - offset)),
          )
      }
      function refresh() {
        notify()
        schedule()
      }
      schedule()
      window.addEventListener('focus', refresh)
      window.addEventListener('popstate', refresh)
      return () => {
        clearTimeout(timer)
        window.removeEventListener('focus', refresh)
        window.removeEventListener('popstate', refresh)
      }
    },
    [read, offset],
  )
  return useSyncExternalStore(subscribe, read)
}
/** Fase otomatis. Parameter now menentukan waktu awal simulasi yang ikut berjalan. */
export function useSessionPhase(session: Session | null | undefined, now?: DateInput) {
  const initial = now === undefined ? undefined : toDate(now).getTime()
  const offset = useMemo(() => (initial === undefined ? 0 : initial - clock.now()), [initial])
  const boundaries = useMemo(
    () => (session?.status === 'scheduled' ? phaseBoundaries(session) : []),
    [session],
  )
  useBoundary(boundaries, offset)
  return session ? getSessionPhase(session, clock.now() + offset) : null
}
