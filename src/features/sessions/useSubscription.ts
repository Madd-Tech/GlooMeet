import { useMemo, useSyncExternalStore } from 'react'
import type { Subscription } from './sessionRepository'

function createStore<T>(subscribe: Subscription<T> | null) {
  let state: { data: T | null; loading: boolean; error: Error | null } = {
    data: null,
    loading: !!subscribe,
    error: null,
  }
  return {
    read: () => state,
    listen: (notify: () => void) => {
      if (!subscribe) return () => {}
      return subscribe({
        next(data) {
          state = { data, loading: false, error: null }
          notify()
        },
        error(error) {
          state = { data: null, loading: false, error }
          notify()
        },
      })
    },
  }
}

export function useSubscription<T>(subscribe: Subscription<T> | null) {
  const store = useMemo(() => createStore(subscribe), [subscribe])
  return useSyncExternalStore(store.listen, store.read)
}
