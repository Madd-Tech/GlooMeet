import { useMemo, useSyncExternalStore } from 'react'
import type { ReadMarker, ReadMarkerKey } from '../../types'
import { readMarkers } from '../../lib/firestore/paths'
import { store } from '../messaging/store'
import { useMessagingUid } from '../messaging/useMessaging'

const initial = {
  markers: new Map<ReadMarkerKey, ReadMarker>(),
  loading: false,
  error: null as Error | null,
}
function channel(uid?: string) {
  let state = { ...initial, loading: !!uid }
  const listeners = new Set<() => void>()
  let stop: (() => void) | undefined
  const emit = (items: ReadMarker[], error: Error | null) => {
    state = { markers: new Map(items.map((x) => [x.key, x])), loading: false, error }
    listeners.forEach((fn) => fn())
  }
  return {
    read: () => state,
    listen(fn: () => void) {
      listeners.add(fn)
      if (uid && !stop)
        stop = store.watch(readMarkers(uid), [])(
          (items) => emit(items, null),
          (error) => emit([], error),
        )
      return () => {
        listeners.delete(fn)
        if (!listeners.size) {
          stop?.()
          stop = undefined
          state = { ...initial, loading: !!uid }
        }
      }
    },
  }
}
const channels = new Map<string, ReturnType<typeof channel>>()
/** Semua pemakai berbagi satu listener per uid, dilepas saat pemakai terakhir unmount. */
export function useReadMarkers() {
  const uid = useMessagingUid()
  const source = useMemo(() => {
    const key = uid ?? ''
    if (!channels.has(key)) channels.set(key, channel(uid))
    return channels.get(key)!
  }, [uid])
  return useSyncExternalStore(source.listen, source.read)
}
