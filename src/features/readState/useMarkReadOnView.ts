import { useEffect } from 'react'
import type { Timestamp } from 'firebase/firestore'
import type { ReadMarkerKey } from '../../types'
import { markRead } from './service'
import { useReadMarkers } from './useReadMarkers'
import { useMessagingUid } from '../messaging/useMessaging'

/** Tandai aktivitas baru hanya ketika dokumen terlihat. */
export function useMarkReadOnView(key: ReadMarkerKey | undefined, lastActivityAt?: Timestamp) {
  const uid = useMessagingUid()
  const { markers, loading, error } = useReadMarkers()
  const last = key ? markers.get(key)?.lastReadAt.valueOf() : undefined
  const activity = lastActivityAt?.valueOf()
  useEffect(() => {
    if (!uid || !key || !activity || loading || error || (last && last >= activity)) return
    const read = () => {
      if (document.visibilityState === 'visible')
        void markRead(key).catch((e) => console.error('Gagal menandai percakapan', e))
    }
    read()
    document.addEventListener('visibilitychange', read)
    return () => document.removeEventListener('visibilitychange', read)
  }, [uid, key, activity, last, loading, error])
}
