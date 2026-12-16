import { useMemo } from 'react'
import { useThreadList } from './useThreadList'

/** Utas tunggal sesuai audience anggota. null saat belum ada balasan pertama. */
export function useThread(groupId?: string, threadId?: string) {
  const q = useMemo(
    () => (groupId && threadId ? { kind: 'detail' as const, groupId, threadId } : null),
    [groupId, threadId],
  )
  const { threads, loading, error } = useThreadList(q)
  return { thread: threads[0] ?? null, loading, error }
}
