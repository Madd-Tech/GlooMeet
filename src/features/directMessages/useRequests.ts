import { useMemo } from 'react'
import { orderBy, where } from 'firebase/firestore'
import { chatRequests } from '../../lib/firestore/paths'
import { useBlockedUsers } from '../moderation/useBlockedUsers'
import { useData, useMessagingUid } from '../messaging/useMessaging'
import { store } from '../messaging/store'
import { isMockGroupData } from '../groups/service'
import { mockBlocked } from './mockData'

/** Masuk hanya menampilkan permintaan pending dari orang yang tidak diblokir. */
function useRequests(incoming: boolean) {
  const uid = useMessagingUid()
  const blocks = useBlockedUsers()
  const source = useMemo(() => {
    if (!uid) return null
    const field = incoming ? 'toUid' : 'fromUid'
    return store.watch(
      chatRequests(),
      [where(field, '==', uid), orderBy('createdAt', 'desc')],
      (r) => r[field] === uid && (!incoming || r.status === 'pending'),
    )
  }, [uid, incoming])
  const { data, loading, error } = useData(source, [])
  const requests = data
    .filter(
      (r) =>
        !incoming ||
        (!blocks.loading &&
          !blocks.error &&
          !blocks.isBlocked(r.fromUid) &&
          !(isMockGroupData && uid && mockBlocked(uid, r.fromUid))),
    )
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis())
  return {
    requests,
    loading: loading || (incoming && blocks.loading),
    error: error ?? (incoming ? blocks.error : null),
  }
}
/** Permintaan yang masih menunggu keputusan kamu. */
export function useIncomingChatRequests() {
  return useRequests(true)
}
/** Riwayat pengiriman termasuk permintaan yang ditolak. */
export function useOutgoingChatRequests() {
  return useRequests(false)
}
