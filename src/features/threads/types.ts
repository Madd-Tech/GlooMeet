import type { Timestamp, WriteBatch } from 'firebase/firestore'
import type { AccountMode, Message, Thread } from '../../types'
import type { Subscribe } from '../groups/useWatch'

/** Untuk jawaban yang belum di-commit, sertakan rootMessage dan UID pemanggil. */
export interface CreateThreadInput {
  groupId: string
  rootMessageId: string
  kind: Thread['kind']
  title?: string
  contextMessageId?: string
  createdBy?: string
  rootMessage?: Pick<Message, 'audience'> & { text: string }
}
export type Action =
  | { type: 'create'; input: CreateThreadInput }
  | { type: 'start' | 'reply'; text: string }
  | { type: 'delete'; messageId: string }
  | { type: 'rename'; title: string }
  | { type: 'resolve' | 'reopen' | 'follow' | 'unfollow' }

export interface Viewer {
  uid: string
  mode: AccountMode
}
export interface ThreadFilter {
  filter: 'all' | 'following'
  status?: Thread['status']
  /** Gunakan utas terakhir halaman sebelumnya, urut createdAt dan id menurun. */
  cursor?: Pick<Thread, 'createdAt' | 'id'>
}
export type ThreadQuery =
  | { kind: 'chat'; groupId: string; since: Timestamp }
  | { kind: 'detail'; groupId: string; threadId: string }
  | { kind: 'group'; groupId: string; options: ThreadFilter }
  | { kind: 'followed' }

export interface ThreadService {
  mockOrigins?(groupId: string): Message[]
  mutate(groupId: string, id: string, action: Action, batch?: WriteBatch): Promise<void>
  watchThreads(viewer: Viewer, query: ThreadQuery): Subscribe<Thread[]>
  watchOrigins(
    viewer: Viewer,
    groupId: string,
    rootId: string,
    ...otherIds: string[]
  ): Subscribe<Message[]>
  watchReplies(viewer: Viewer, groupId: string, id: string, size: number): Subscribe<Message[]>
  context(groupId: string, id: string, size: number): Promise<ThreadContext>
}

export interface ThreadContext {
  root: ContextMessage
  context: ContextMessage | null
  replies: ContextMessage[]
}
export type ContextMessage = Pick<Message, 'id' | 'senderId'> & { text: string }
