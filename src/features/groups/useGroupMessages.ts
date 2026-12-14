import { useCallback, useState } from 'react'
import { groupsService } from './service'
import type { MessageDoc } from './types'
import { useWatch, type Subscribe } from './useWatch'

export const MESSAGE_PAGE_SIZE = 50

interface Page {
  groupId: string
  limit: number
  messages: MessageDoc[]
}

export interface UseGroupMessagesResult {
  /** Urut dari yang terlama ke terbaru (siap dirender dari atas ke bawah). */
  messages: MessageDoc[]
  /** true hanya saat memuat pertama kali; saat `loadMore` pesan lama tetap tampil. */
  loading: boolean
  /** true saat `loadMore` sedang mengambil pesan lebih lama. */
  loadingMore: boolean
  error: Error | null
  /** Mungkin masih ada pesan lebih lama dari yang dimuat. */
  hasMore: boolean
  /** Menambah `MESSAGE_PAGE_SIZE` pesan lebih lama. */
  loadMore: () => void
}

/**
 * Pesan chat grup secara realtime: `MESSAGE_PAGE_SIZE` pesan terbaru, bertambah lewat
 * `loadMore()`. Pesan baru (dari siapa pun) langsung masuk ke `messages`.
 *
 * ```tsx
 * const { messages, loading, hasMore, loadMore } = useGroupMessages(grupId)
 * ```
 *
 * Kerangka dari Prompt 2.1. Detail chat (pesan terhapus, pin, audience, blokir,
 * penanda belum dibaca) dilengkapi di Prompt 2.4. Pesan dengan `deletedAt` tetap
 * ada di daftar; layar yang menampilkan "Pesan dihapus".
 *
 * @param groupId `undefined` = tidak berlangganan.
 */
export function useGroupMessages(groupId: string | undefined): UseGroupMessagesResult {
  const [limitState, setLimitState] = useState({ groupId, limit: MESSAGE_PAGE_SIZE })
  // Ganti grup = mulai lagi dari satu halaman.
  const limit = limitState.groupId === groupId ? limitState.limit : MESSAGE_PAGE_SIZE

  const subscribe = useCallback<Subscribe<Page>>(
    (next, onError) => {
      const id = groupId ?? ''
      return groupsService.watchMessages(
        id,
        limit,
        (messages) => next({ groupId: id, limit, messages }),
        onError,
      )
    },
    [groupId, limit],
  )
  const { data, loading, error, previous } = useWatch<Page | null>(groupId ? subscribe : null, null)

  const stale = previous && previous.groupId === groupId ? previous : null
  const page = data ?? stale
  const messages = page?.messages ?? []

  const loadMore = useCallback(() => {
    setLimitState({ groupId, limit: limit + MESSAGE_PAGE_SIZE })
  }, [groupId, limit])

  return {
    messages,
    loading: loading && !stale,
    loadingMore: loading && stale !== null,
    error,
    hasMore: page !== null && page.messages.length >= page.limit,
    loadMore,
  }
}
