import { useReadMarkers } from '../readState/useReadMarkers'
import { notificationSources as sources } from './notificationSources'
import type { Notice } from './notificationRenderers'
import type { ReadMarker, ReadMarkerKey } from '../../types'

function presented(item: Notice, markers: Map<ReadMarkerKey, ReadMarker>) {
  const render =
    item.type === 'session_reminder' ||
    item.type === 'thread_reply' ||
    item.type === 'group_join_request'
      ? sources[item.type].render
      : sources.stored.renderers[item.type]
  const keys: ReadMarkerKey[] = [`derived:${item.id}`, 'derived:all']
  if (item.type === 'thread_reply') keys.push(`thread:${item.ref.groupId}:${item.ref.threadId}`)
  const read =
    item.read ??
    keys.some((key) => {
      const marker = markers.get(key)
      return marker && marker.lastReadAt.valueOf() >= item.createdAt.valueOf()
    })
  return {
    ...item,
    ...render(item),
    read,
    derived: item.read === undefined,
  }
}
/** Gabungkan sumber tersimpan dan turunan menurut waktu kejadian terbaru. */
export function useNotifications() {
  const stored = sources.stored.useItems()
  const sessions = sources.session_reminder.useItems()
  const replies = sources.thread_reply.useItems()
  const requests = sources.group_join_request.useItems()
  const markers = useReadMarkers()
  const all = [stored, sessions, replies, requests]
  const items = all
    .flatMap((s) => s.items)
    .map((item) => presented(item, markers.markers))
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis() || a.id.localeCompare(b.id))
  return {
    items,
    loading: markers.loading || all.some((s) => s.loading),
    error: markers.error ?? all.find((s) => s.error)?.error ?? null,
  }
}
/** Jumlah notifikasi yang belum dibaca untuk badge. */
export function useUnreadNotificationCount() {
  const { items, loading } = useNotifications()
  return loading ? 0 : items.filter((item) => !item.read).length
}
