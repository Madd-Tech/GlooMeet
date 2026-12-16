import { useMemo } from 'react'
import { where, orderBy } from 'firebase/firestore'
import { chats } from '../../lib/firestore/paths'
import { store } from '../messaging/store'
import { useMessagingUid, useData } from '../messaging/useMessaging'

/** Percakapan peserta aktif, terbaru dahulu. */
export function useMyChats() {
  const uid = useMessagingUid()
  const source = useMemo(
    () =>
      uid
        ? store.watch(
            chats(),
            [where('participantIds', 'array-contains', uid), orderBy('lastMessageAt', 'desc')],
            (c) => c.participantIds.includes(uid),
          )
        : null,
    [uid],
  )
  const { data, loading, error } = useData(source, [])
  return {
    chats: [...data].sort((a, b) => b.lastMessageAt.toMillis() - a.lastMessageAt.toMillis()),
    loading,
    error,
  }
}
