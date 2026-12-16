import { useEffect, useMemo, useState } from 'react'
import { Timestamp } from 'firebase/firestore'
import { notificationItems } from '../../lib/firestore/paths'
import type { DerivedNotificationType } from '../../types'
import { groupsService, isMockGroupData } from '../groups/service'
import type { MyGroup } from '../groups/useMyGroups'
import type { Subscribe } from '../groups/useWatch'
import { sessionReminderDue } from '../messaging/messagingRules'
import { useData, useGroupRows, useMessagingUid } from '../messaging/useMessaging'
import { store } from '../messaging/store'
import { now } from '../sessions/clock'
import { useMySessions } from '../sessions/useMySessions'
import { useFollowedThreads } from '../threads/useFollowedThreads'
import { exampleSession } from './mockData'
import { notificationRenderers, type Notice } from './notificationRenderers'

type Result = { items: Notice[]; loading: boolean; error: Error | null }
function useStored() {
  const uid = useMessagingUid()
  const source = useMemo(() => (uid ? store.watch(notificationItems(uid), []) : null), [uid])
  const { data, loading, error } = useData(source, [])
  return { items: data, loading, error }
}
const reminderBase = now()
function useReminders(): Result {
  const uid = useMessagingUid()
  const [time, setTime] = useState(now)

  useEffect(() => {
    const timer = setInterval(() => setTime(now()), 15000)
    return () => clearInterval(timer)
  }, [])
  const hour = Math.floor(time / 3600000) * 3600000
  const { data, loading, error } = useMySessions({ from: hour, to: hour + 7200000 })
  const sessions = [...(data ?? [])]
  if (uid && isMockGroupData) sessions.push(exampleSession(uid, reminderBase))
  return {
    loading,
    error,
    items: sessions
      .filter((s) => uid && sessionReminderDue(s, uid, time))
      .map((s) => ({
        id: 'session:' + s.id,
        type: 'session_reminder',
        ref: { sessionId: s.id },
        fromUid: s.hostId,
        createdAt: Timestamp.fromMillis(s.startAt.toMillis() - 3600000),
      })),
  }
}
function useReplies(): Result {
  const uid = useMessagingUid()
  const { threads, loading, error } = useFollowedThreads()
  return {
    loading,
    error,
    items: threads.flatMap((t) =>
      t.lastReplyAt && t.lastReplySenderId && t.lastReplySenderId !== uid && t.lastReplyPreview
        ? [
            {
              id: 'thread:' + t.groupId + ':' + t.id,
              type: 'thread_reply' as const,
              fromUid: t.lastReplySenderId,
              ref: { groupId: t.groupId, threadId: t.id },
              createdAt: t.lastReplyAt,
            },
          ]
        : [],
    ),
  }
}
function requests({ group, member }: MyGroup): Subscribe<Notice[]> {
  return (next, error) => {
    if (member.role === 'member') {
      next([])
      return () => {}
    }
    return groupsService.watchPendingJoinRequests(
      group.id,
      (rows) =>
        next(
          rows.map((row) => ({
            id: 'join:' + group.id + ':' + row.uid,
            type: 'group_join_request',
            fromUid: row.uid,
            ref: { groupId: group.id, requestId: row.uid },
            createdAt: row.createdAt,
          })),
        ),
      error,
    )
  }
}
function useJoinRequests(): Result {
  const { data, loading, error } = useGroupRows(requests)
  return { items: data, loading, error }
}

/** Untuk sumber baru tambahkan jenis, renderer dan useItems di sini, lalu panggil
 * secara statis di useNotifications agar urutan hook React selalu tetap.
 * ID harus stabil per peristiwa atau objek, createdAt mengikuti aktivitas terbaru.
 * Afinitas cukup memanggil notify karena kedua jenisnya sudah terdaftar. */
export const notificationSources = {
  stored: { useItems: useStored, renderers: notificationRenderers },
  session_reminder: { useItems: useReminders, render: notificationRenderers.session_reminder },
  thread_reply: { useItems: useReplies, render: notificationRenderers.thread_reply },
  group_join_request: {
    useItems: useJoinRequests,
    render: notificationRenderers.group_join_request,
  },
} satisfies Record<
  DerivedNotificationType,
  { useItems: () => Result; render: typeof notificationRenderers.thread_reply }
> & { stored: { useItems: () => Result; renderers: typeof notificationRenderers } }
