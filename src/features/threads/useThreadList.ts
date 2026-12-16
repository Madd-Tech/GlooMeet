import { useMemo } from 'react'
import type { Thread } from '../../types'
import { useChatAccess } from '../groups/chat/useChatAccess'
import { useWatch } from '../groups/useWatch'
import { threadService } from './service'
import type { ThreadQuery } from './types'

const empty: Thread[] = []
/** Lepas listener dan kosongkan data saat akun, grup, atau akses berubah. */
export function useThreadList(q: Exclude<ThreadQuery, { kind: 'followed' }> | null) {
  const { member, mode, loading, error } = useChatAccess(q?.groupId)
  const uid = member?.accountMode === mode ? member?.uid : undefined
  const source = useMemo(
    () => (uid && mode && q ? threadService.watchThreads({ uid, mode }, q) : null),
    [uid, mode, q],
  )
  const result = useWatch(source, empty)
  return {
    threads: result.error ? empty : result.data,
    loading: loading || result.loading,
    error: error ?? result.error,
  }
}
