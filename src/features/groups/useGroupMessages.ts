import { useCallback } from 'react'
import { groupsService } from './service'
import { MESSAGE_PAGE_SIZE, type ChatCursor, type MessageDoc, type Unsubscribe } from './types'
import { useWatch, type Subscribe } from './useWatch'
import { useChatAccess } from './chat/useChatAccess'
import { compareMessages } from './chat/messageGrouping'
export { MESSAGE_PAGE_SIZE } from './types'

export interface UseGroupMessagesResult {
  messages: MessageDoc[]
  loading: boolean
  loadingMore: boolean
  error: Error | null
  hasMore: boolean
  loadMore: () => void
}

const empty: UseGroupMessagesResult = {
  messages: [],
  loading: false,
  loadingMore: false,
  error: null,
  hasMore: false,
  loadMore: () => {},
}

/** Pesan anggota aktif, terlama dahulu. Setiap halaman dilepas saat grup, akun atau akses berubah. */
export function useGroupMessages(groupId: string | undefined) {
  const { member, mode, loading, error } = useChatAccess(groupId)
  const uid = member?.uid
  const subscribe = useCallback<Subscribe<UseGroupMessagesResult>>(
    (next, onError) => {
      if (!groupId || !mode || !uid) return () => {}
      const stops: Unsubscribe[] = []
      // Pesan yang terdorong keluar dari jendela terbaru tetap ada saat pengguna membaca riwayat.
      const known = new Map<string, MessageDoc>()
      let messages: MessageDoc[] = []
      let loadingMore = false,
        hasMore = false,
        active = true
      let oldestPage = 0
      let coveredBefore: ChatCursor | undefined
      let lastWindow: MessageDoc[] = []
      function emit() {
        if (active)
          next({
            messages,
            hasMore,
            loadingMore,
            loadMore,
            loading: false,
            error: null,
          })
      }
      function loadMore() {
        if (!active || loadingMore || !hasMore || !messages.length) return
        loadingMore = true
        emit()
        listen(messages[0])
      }
      // Saat jendela terbaru bergeser, pertahankan satu listener per 50 pesan
      // agar pin dan penghapusan tetap tersinkron pada riwayat yang sudah tampil.
      function preserveHistory(rows: MessageDoc[]) {
        if (rows.length < MESSAGE_PAGE_SIZE || rows.some((m) => m.pending)) return
        const first = lastWindow[0]
        const last = lastWindow.at(-1)
        if (
          first &&
          last &&
          compareMessages(rows[0], first) > 0 &&
          (!coveredBefore || compareMessages(first, coveredBefore) >= 0)
        ) {
          const cursor = rows.find((row) => compareMessages(row, last) > 0)
          if (cursor) {
            coveredBefore = cursor
            listen(cursor, true)
          }
        }
        lastWindow = rows
      }
      function listen(before?: ChatCursor, preserve = false) {
        const page = preserve ? 0 : ++oldestPage
        let pending: string[] = []
        stops.push(
          groupsService.watchMessages(
            groupId!,
            { mode: mode!, before },
            (rows) => {
              if (!active) return
              if (!before) preserveHistory(rows)
              for (const id of pending) if (known.get(id)?.pending) known.delete(id)
              pending = rows.filter((m) => m.pending).map((m) => m.id)
              for (const m of rows) known.set(m.id, m)
              messages = [...known.values()].sort(compareMessages)
              if (page === oldestPage) {
                loadingMore = false
                hasMore = rows.length === MESSAGE_PAGE_SIZE
              }
              emit()
            },
            onError,
          ),
        )
      }
      listen()
      return () => {
        active = false
        for (const stop of stops) stop()
      }
    },
    [groupId, mode, uid],
  )
  const result = useWatch(groupId && uid && mode ? subscribe : null, empty)
  return {
    ...result.data,
    loading: loading || result.loading,
    error: error ?? result.error,
    member,
    mode,
    accessLoading: loading,
  }
}
