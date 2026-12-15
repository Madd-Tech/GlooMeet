import { useLayoutEffect, useRef, useState } from 'react'
import type { MessageDoc } from '../types'
import type { UseGroupMessagesResult } from '../useGroupMessages'

/** Mempertahankan gelembung pertama yang terlihat, termasuk bila ada pesan masuk saat paging. */
export function useChatScroll(rows: MessageDoc[], chat: UseGroupMessagesResult) {
  const viewport = useRef<HTMLDivElement>(null)
  const bottom = useRef(true)
  const last = useRef<string | undefined>(undefined)
  const anchor = useRef<{ el: HTMLElement; y: number } | null>(null)
  const [unread, setUnread] = useState(false)
  const newest = rows.at(-1)?.id
  const first = rows[0]?.id
  function older() {
    const box = viewport.current
    if (!box || !chat.hasMore || chat.loadingMore || anchor.current) return
    const top = box.getBoundingClientRect().top
    const el = Array.from(box.querySelectorAll<HTMLElement>('[data-message]')).find(
      (m) => m.getBoundingClientRect().bottom > top,
    )
    if (el) anchor.current = { el, y: el.getBoundingClientRect().top }
    chat.loadMore()
  }
  function jump() {
    const box = viewport.current
    if (box) box.scrollTop = box.scrollHeight
    bottom.current = true
    setUnread(false)
  }
  function onScroll() {
    const box = viewport.current
    if (!box) return
    bottom.current = box.scrollHeight - box.scrollTop - box.clientHeight <= 32
    if (bottom.current) setUnread(false)
    else if (box.scrollTop <= 48) older()
  }
  useLayoutEffect(() => {
    const box = viewport.current
    if (!box) return
    if (anchor.current && !chat.loadingMore) {
      const { el, y } = anchor.current
      if (el.isConnected) box.scrollTop += el.getBoundingClientRect().top - y
      anchor.current = null
    }
    if (bottom.current) box.scrollTop = box.scrollHeight
    else if (last.current && newest !== last.current && rows.some((m) => m.id === last.current)) {
      queueMicrotask(() => {
        if (!bottom.current) setUnread(true)
      })
    }
    last.current = newest
  }, [newest, first, chat.loadingMore, rows])
  useLayoutEffect(() => {
    const box = viewport.current
    if (!box) return
    const observer = new ResizeObserver(() => {
      if (bottom.current) box.scrollTop = box.scrollHeight
    })
    observer.observe(box)
    return () => observer.disconnect()
  }, [])
  return { viewport, older, onScroll, jump, unread }
}
