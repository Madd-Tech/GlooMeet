import type { Timestamp } from 'firebase/firestore'
import type { GroupMember, Message, Sanction, Thread } from '../../types'
import { canStartThread, canReplyInThread, canManageThread } from '../messaging/messagingRules'
import { buildReplyUpdate, buildThreadDoc, checkedTitle, addFollower } from './threadModel'
import type { Action } from './types'

interface Snapshot {
  groupId: string
  id: string
  member: GroupMember
  sanction: Pick<Sanction, 'level' | 'until'> | null
  current?: Thread
  root?: Message
  target?: Message
  replyId: string
  now: Timestamp
}

/** Pemeriksaan tambahan untuk pembacaan dokumen tunggal dan data dummy. */
export function visible(item: Pick<Message, 'audience'>, mode: GroupMember['accountMode']) {
  return item.audience === 'all' || item.audience === mode
}

/** Satu perubahan atomik, digunakan oleh transaksi Firestore dan penyimpanan dummy. */
export function changeThread(state: Snapshot, action: Action): { thread: Thread; reply?: Message } {
  const { groupId, id, member, sanction, current, root, target, replyId, now } = state
  const { uid, role, accountMode } = member
  const denied = new Error('Kamu tidak bisa melakukan tindakan ini di utas tersebut.')
  if (
    current &&
    (!visible(current, accountMode) || current.groupId !== groupId || current.rootMessageId !== id)
  )
    throw denied
  let thread = current
  if (action.type === 'create' || action.type === 'start') {
    const input = action.type === 'create' ? action.input : undefined
    const source = input?.rootMessage
      ? { ...input.rootMessage, type: 'glooai' as const, createdAt: now }
      : root
    if (
      !source ||
      (root && root.id !== id) ||
      (source.type !== 'text' && source.type !== 'glooai') ||
      !visible(source, accountMode) ||
      !canStartThread(source, member, sanction, now)
    )
      throw denied
    if (
      input &&
      (input.kind !== 'glooai' ||
        source.type !== 'glooai' ||
        (input.createdBy !== undefined && input.createdBy !== uid))
    )
      throw denied
    if (current && (input || current.audience !== source.audience)) throw denied
    thread ??= {
      id,
      ...buildThreadDoc(
        {
          groupId,
          rootMessageId: id,
          rootCreatedAt: source.createdAt,
          kind: source.type === 'text' ? 'member' : 'glooai',
          createdBy: uid,
          audience: source.audience,
          text: source.text,
          title: input?.title,
          contextMessageId: input?.contextMessageId,
        },
        { now },
      ),
    }
    if (input) return { thread }
  }
  if (!thread) throw denied
  switch (action.type) {
    case 'start':
    case 'reply': {
      if (!canReplyInThread(thread, member, sanction, now)) throw denied
      const text = action.text.trim()
      if (!text || Array.from(text).length > 2000)
        throw new Error('Isi balasan harus 1–2.000 karakter.')
      const reply = {
        id: replyId,
        type: 'text' as const,
        senderId: uid,
        senderDisplayName: member.displayName,
        senderPhotoURL: member.photoURL,
        text,
        audience: thread.audience,
        createdAt: now,
      }
      return { thread: { ...thread, ...buildReplyUpdate(thread, reply, { now }) }, reply }
    }
    case 'follow':
      return { thread: { ...thread, followerUids: addFollower(thread.followerUids, uid) } }
    case 'unfollow':
      return { thread: { ...thread, followerUids: thread.followerUids.filter((x) => x !== uid) } }
    case 'delete': {
      if (
        (role !== 'admin' && role !== 'owner') ||
        !target ||
        target.id !== action.messageId ||
        target.deletedAt ||
        !visible(target, accountMode)
      )
        throw denied
      return {
        thread:
          thread.lastReplyMessageId === target.id ? { ...thread, lastReplyPreview: '' } : thread,
        reply: {
          ...target,
          ...('text' in target ? { text: '' } : {}),
          deletedAt: now,
          deletedBy: uid,
          deletedByRole: 'admin',
          pinned: false,
        },
      }
    }
    default:
      if (!canManageThread(thread, uid, role)) throw denied
      if (action.type === 'rename')
        return { thread: { ...thread, title: checkedTitle(action.title) } }
      if (action.type === 'resolve' && thread.status === 'active')
        return { thread: { ...thread, status: 'resolved', resolvedBy: uid } }
      if (action.type === 'reopen' && thread.status === 'resolved') {
        const reopened = { ...thread, status: 'active' as const }
        delete reopened.resolvedBy
        return { thread: reopened }
      }
      throw denied
  }
}
