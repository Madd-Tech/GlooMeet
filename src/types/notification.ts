import type { Timestamp } from 'firebase/firestore'

export type NotificationType =
  | 'session_reminder'
  | 'chat_request'
  | 'approval_pending'
  | 'affinity_progress'
  | 'affinity_special'
  | 'group_join_request'

/** Dokumen `users/{uid}/notifications/{id}`. Ditulis server; klien hanya mengubah `read`. */
export interface Notification {
  id: string
  type: NotificationType
  title: string
  body: string
  /** Path di aplikasi yang dibuka saat notifikasi diklik, mis. '/grup/abc/chat'. */
  link?: string
  read: boolean
  createdAt: Timestamp
}
