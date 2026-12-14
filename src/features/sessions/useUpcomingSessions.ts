import { useMemo } from 'react'
import type { SessionParent } from '../../types'
import { repository } from './repository'
import { useSubscription } from './useSubscription'
import { useBoundary } from './useSessionPhase'
import * as clock from './clock'

/** Sesi terjadwal yang belum mulai pada grup atau chat, urut waktu mulai. */
export function useUpcomingSessions({ kind, id }: SessionParent) {
  const subscription = useMemo(
    () => repository().watchList({ parent: { kind, id }, from: clock.now() }),
    [kind, id],
  )
  const result = useSubscription(subscription)
  const rows = useMemo(() => result.data?.filter((s) => s.status === 'scheduled'), [result.data])
  const boundaries = useMemo(() => rows?.map((s) => s.startAt.toMillis()) ?? [], [rows])
  const next = useBoundary(boundaries)
  return { ...result, data: rows?.filter((s) => s.startAt.toMillis() >= next) ?? null }
}
