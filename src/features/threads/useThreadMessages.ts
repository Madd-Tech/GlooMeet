import { useMemo } from 'react'
import { useChatAccess } from '../groups/chat/useChatAccess'
import { useWatch, type Subscribe } from '../groups/useWatch'
import { MESSAGE_PAGE_SIZE } from '../groups/types'
import type { Message } from '../../types'
import { threadService } from './service'

const empty = { messages: [] as Message[], loadingMore: false, loadMore: () => {}, hasMore: false }
/** Satu jendela realtime yang diperbesar 50 balasan setiap loadMore, terlama dahulu. */
export function useThreadMessages(groupId?: string, threadId?: string) {
  const { member, mode, loading, error } = useChatAccess(groupId)
  const uid = member?.accountMode === mode ? member?.uid : undefined
  const subscribe = useMemo<Subscribe<typeof empty> | null>(() => {
    if (!groupId || !threadId || !uid || !mode) return null
    const viewer = { uid, mode }
    const group = groupId
    const id = threadId
    return (next, fail) => {
      let size = MESSAGE_PAGE_SIZE,
        active = true,
        busy = false
      let stop: () => void
      function listen() {
        stop = threadService.watchReplies(
          viewer,
          group,
          id,
          size,
        )((messages) => {
          busy = false
          const hasMore = messages.length === size
          function loadMore() {
            if (!hasMore || busy || !active) return
            busy = true
            next({ messages, hasMore, loadingMore: true, loadMore })
            stop()
            size += MESSAGE_PAGE_SIZE
            listen()
          }
          next({ messages, hasMore, loadingMore: false, loadMore })
        }, fail)
      }
      listen()
      return () => {
        active = false
        stop()
      }
    }
  }, [uid, mode, groupId, threadId])
  const result = useWatch(subscribe, empty)
  return {
    ...(result.error ? empty : result.data),
    loading: loading || result.loading,
    error: error ?? result.error,
  }
}
