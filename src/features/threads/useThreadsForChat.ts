import { useMemo } from 'react'
import { Timestamp } from 'firebase/firestore'
import { useThreadList } from './useThreadList'

/** Satu kueri untuk semua footer, mulai dari waktu pesan tertua yang dimuat. */
export function useThreadsForChat(groupId?: string, sinceRootCreatedAt?: Timestamp) {
  const seconds = sinceRootCreatedAt?.seconds,
    nanos = sinceRootCreatedAt?.nanoseconds
  const q = useMemo(
    () =>
      groupId && seconds !== undefined && nanos !== undefined
        ? { kind: 'chat' as const, groupId, since: new Timestamp(seconds, nanos) }
        : null,
    [groupId, seconds, nanos],
  )
  const { threads } = useThreadList(q)
  return useMemo(() => new Map(threads.map((t) => [t.rootMessageId, t])), [threads])
}
