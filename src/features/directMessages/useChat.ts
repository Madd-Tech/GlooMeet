import { useMemo } from 'react'
import { chat } from '../../lib/firestore/paths'
import { store } from '../messaging/store'
import { useData, useMessagingUid } from '../messaging/useMessaging'
import { useBlockedUsers } from '../moderation/useBlockedUsers'
import { isMockGroupData } from '../groups/service'
import { mockBlocked } from './mockData'

/** Kembalikan null untuk nonpeserta, termasuk moderator. */
export function useChat(id?: string) {
  const uid = useMessagingUid()
  const source = useMemo(() => (uid && id ? store.one(chat(id)) : null), [id, uid])
  const { data, loading, error } = useData(source, null)
  const blocks = useBlockedUsers()
  const item = uid && data?.participantIds.includes(uid) ? data : null
  const other = item?.participantIds.find((p) => p !== uid)
  const blocked =
    blocks.isBlocked(other) || !!(isMockGroupData && uid && other && mockBlocked(uid, other))
  return { chat: item, blocked, loading: loading || blocks.loading, error: error ?? blocks.error }
}
