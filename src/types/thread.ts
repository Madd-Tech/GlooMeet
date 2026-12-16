import type { Timestamp } from 'firebase/firestore'
import type { MessageAudience } from './message'

/** groups/{groupId}/threads/{rootMessageId}. Balasan memakai Message di subkoleksi messages. */
export interface Thread {
  id: string
  groupId: string
  rootMessageId: string
  rootCreatedAt: Timestamp
  /** Pertanyaan anggota yang dijawab GlooAI. */
  contextMessageId?: string
  kind: 'member' | 'glooai'
  title: string
  createdBy: string
  audience: MessageAudience
  status: 'active' | 'resolved'
  resolvedBy?: string
  replyCount: number
  /** Metadata terakhir belum ada saat GlooAI baru menjawab. */
  lastReplyAt?: Timestamp
  lastReplyMessageId?: string
  lastReplySenderId?: string
  lastReplyPreview?: string
  /** Maksimal 20 uid untuk avatar. */
  participantUids: string[]
  /** Maksimal 100 uid untuk notifikasi. */
  followerUids: string[]
  createdAt: Timestamp
}
