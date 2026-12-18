import { useLayoutEffect, useRef, type RefObject } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { UseGroupMessagesResult } from '../groups'

/** Temukan induk yang dirujuk menu utas, termasuk pada halaman riwayat yang lebih lama. */
export function useLocateMessage(
  viewport: RefObject<HTMLDivElement | null>,
  chat: UseGroupMessagesResult,
) {
  const [params] = useSearchParams()
  const id = params.get('pesan')
  const done = useRef<string | null>(null)
  const search = useRef({ id, pages: 0 })
  useLayoutEffect(() => {
    if (search.current.id !== id) {
      search.current = { id, pages: 0 }
      done.current = null
    }
    if (
      !id ||
      done.current === id ||
      chat.loading ||
      chat.loadingMore ||
      chat.error ||
      !viewport.current
    )
      return
    const row = Array.from(viewport.current.querySelectorAll<HTMLElement>('[data-message]')).find(
      (el) => el.dataset.message === id,
    )
    if (row) {
      done.current = id
      row.tabIndex = -1
      row.focus({ preventScroll: true })
      row.scrollIntoView({ block: 'center' })
    } else if (chat.hasMore && search.current.pages < 4) {
      // Batasi pembacaan otomatis dari URL. Riwayat lebih lama tetap bisa dimuat manual.
      search.current.pages++
      chat.loadMore()
    }
  }, [chat, id, viewport])
}
