import { useMemo } from 'react'
import { useAuth } from '../auth/useAuth'
import { toDate } from '../../lib/date'
import type { TimeRange } from './sessionTypes'
import { repository } from './repository'
import { useSubscription } from './useSubscription'

/** Sesi yang diikuti pada rentang [from, to), diurutkan menurut startAt. */
export function useMySessions(range: TimeRange) {
  const uid = useAuth().profile?.uid
  const from = toDate(range.from).getTime(),
    to = toDate(range.to).getTime()
  return useSubscription(
    useMemo(() => (uid ? repository().watchList({ uid, from, to }) : null), [uid, from, to]),
  )
}
