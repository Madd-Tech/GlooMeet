import type { Timestamp } from 'firebase/firestore'

export type StoredNotificationType =
  | 'chat_request'
  | 'chat_request_accepted'
  | 'group_join_result'
  | 'sanction'
  | 'session_cancelled'
  | 'session_updated'
  | 'approval_pending'
  | 'affinity_progress'
  | 'affinity_special'

export type DerivedNotificationType = 'session_reminder' | 'thread_reply' | 'group_join_request'
export type NotificationType = StoredNotificationType | DerivedNotificationType

/** notifications/{uid}/items/{id}. Teks dan tujuan ditentukan registry klien. */
export interface Notification {
  id: string
  type: StoredNotificationType
  fromUid: string
  ref: {
    groupId?: string
    chatId?: string
    requestId?: string
    sessionId?: string
    threadId?: string
  }
  result?: 'accepted' | 'rejected'
  read: boolean
  createdAt: Timestamp
}
