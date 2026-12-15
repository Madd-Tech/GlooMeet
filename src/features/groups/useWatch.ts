import { useEffect, useState } from 'react'
import type { OnError, Unsubscribe } from './types'

/** Fungsi berlangganan yang dibuat dengan `useCallback`, atau `null` bila belum bisa berlangganan. */
export type Subscribe<T> = (next: (value: T) => void, onError: OnError) => Unsubscribe

export interface WatchResult<T> {
  /** Nilai terbaru dari langganan yang sedang aktif, atau `initial` selama memuat. */
  data: T
  /** true sampai nilai pertama datang. false bila `subscribe` null. */
  loading: boolean
  error: Error | null
  /** Nilai terakhir dari langganan sebelumnya (mis. sebelum `limit` dinaikkan). */
  previous: T | undefined
}

interface State<T> {
  source: Subscribe<T> | null
  data: T | undefined
  error: Error | null
}

/**
 * Dasar semua hook realtime grup. Berlangganan ulang setiap identitas `subscribe`
 * berubah, dan berhenti berlangganan saat unmount.
 */
export function useWatch<T>(subscribe: Subscribe<T> | null, initial: T): WatchResult<T> {
  const [state, setState] = useState<State<T>>({ source: null, data: undefined, error: null })

  useEffect(() => {
    if (!subscribe) return
    return subscribe(
      (data) => setState({ source: subscribe, data, error: null }),
      (error) =>
        setState((prev) => ({
          source: subscribe,
          data: prev.source === subscribe ? prev.data : undefined,
          error,
        })),
    )
  }, [subscribe])

  const current = subscribe !== null && state.source === subscribe
  return {
    data: current && state.data !== undefined ? state.data : initial,
    loading: subscribe !== null && !current,
    error: current ? state.error : null,
    previous: current ? undefined : state.data,
  }
}
