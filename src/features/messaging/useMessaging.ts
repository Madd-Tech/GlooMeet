import { useMemo } from 'react'
import { useAuth } from '../auth/useAuth'
import { useWatch, type Subscribe } from '../groups/useWatch'
import { useMyGroups, type MyGroup } from '../groups/useMyGroups'

/** Kunci listener berganti bersama identitas login. */
export function useMessagingUid() {
  const { status, profile } = useAuth()
  return status === 'ready' ? profile?.uid : undefined
}
/** Hapus data segera ketika hak akses atau akun berubah. */
export function useData<T>(source: Subscribe<T> | null, empty: T) {
  const { data, loading, error } = useWatch(source, empty)
  return { data: error ? empty : data, loading, error }
}

/** Satu listener tambahan per grup, dilepas bersama daftar grup. */
export function useGroupRows<T>(listen: (row: MyGroup) => Subscribe<T[]>, enabled = true) {
  const mine = useMyGroups()
  const source = useMemo<Subscribe<T[]> | null>(() => {
    if (!enabled || !mine.groups.length) return null
    return (next, error) => {
      const byGroup = new Map<string, T[]>()
      const stops = mine.groups.map((row) =>
        listen(row)((items) => {
          byGroup.set(row.group.id, items)
          if (byGroup.size === mine.groups.length) next([...byGroup.values()].flat())
        }, error),
      )
      return () => stops.forEach((stop) => stop())
    }
  }, [mine.groups, listen, enabled])
  const result = useData(source, [])
  return {
    data: mine.error ? [] : result.data,
    loading: mine.loading || result.loading,
    error: mine.error ?? result.error,
  }
}
