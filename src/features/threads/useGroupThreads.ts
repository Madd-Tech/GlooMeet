import { useMemo } from 'react'
import { Timestamp } from 'firebase/firestore'
import type { ThreadFilter } from './types'
import { useThreadList } from './useThreadList'

/** Maksimal 50 utas per halaman, terbaru dahulu. Teruskan baris terakhir sebagai cursor. */
export function useGroupThreads(
  groupId: string | undefined,
  { filter, status, cursor }: ThreadFilter = { filter: 'all' },
) {
  const id = cursor?.id,
    seconds = cursor?.createdAt.seconds,
    nanos = cursor?.createdAt.nanoseconds
  const q = useMemo(
    () =>
      groupId
        ? {
            kind: 'group' as const,
            groupId,
            options: {
              filter,
              status,
              cursor:
                id && seconds !== undefined && nanos !== undefined
                  ? { id, createdAt: new Timestamp(seconds, nanos) }
                  : undefined,
            },
          }
        : null,
    [groupId, filter, status, id, seconds, nanos],
  )
  return useThreadList(q)
}
