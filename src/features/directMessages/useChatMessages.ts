import { useMemo } from 'react'
import { orderBy } from 'firebase/firestore'
import { chatMessages } from '../../lib/firestore/paths'
import { compareMessages } from '../groups/chat/messageGrouping'
import { store } from '../messaging/store'
import { useData } from '../messaging/useMessaging'
import { useChat } from './useChat'

/** Dengarkan pesan setelah memastikan user adalah peserta chat. */
export function useChatMessages(id?: string) {
  const access = useChat(id)
  const activeId = access.chat?.id
  const source = useMemo(
    () => (activeId ? store.watch(chatMessages(activeId), [orderBy('createdAt')]) : null),
    [activeId],
  )
  const { data, loading, error } = useData(source, [])
  return {
    messages: access.blocked || access.error ? [] : [...data].sort(compareMessages),
    loading: loading || access.loading,
    error: error ?? access.error,
  }
}
