import { useMemo } from 'react'
import { useAuth } from '../auth/useAuth'
import { useWatch } from '../groups/useWatch'
import { groupsService } from '../groups/service'
import type { Membership } from '../groups/types'
import type { Thread } from '../../types'
import { threadService } from './service'

const empty: Thread[] = []
/** Sumber notifikasi lintas grup. Segera sembunyikan utas saat pengguna keluar dari grup. */
export function useFollowedThreads() {
  const { profile, status } = useAuth()
  const uid = status === 'ready' ? profile?.uid : undefined,
    mode = profile?.accountMode
  const source = useMemo(() => {
    if (!uid || !mode) return null
    const watch = threadService.watchThreads({ uid, mode }, { kind: 'followed' })
    return (next: (rows: Thread[]) => void, error: (e: Error) => void) => {
      let groups: Set<string> | undefined, rows: Thread[] | undefined
      function emit() {
        if (groups && rows) next(rows.filter((t) => groups?.has(t.groupId)))
      }
      const stopGroups = groupsService.watchMyMemberships(
        uid,
        (list: Membership[]) => {
          groups = new Set(list.filter((m) => m.member.accountMode === mode).map((m) => m.groupId))
          emit()
        },
        error,
      )
      const stopThreads = watch((data) => {
        rows = data
        emit()
      }, error)
      return () => {
        stopGroups()
        stopThreads()
      }
    }
  }, [uid, mode])
  const { data, loading, error } = useWatch(source, empty)
  return { threads: error ? empty : data, loading, error }
}
