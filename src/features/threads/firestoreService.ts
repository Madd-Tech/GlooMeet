import {
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  limitToLast,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  Timestamp,
  where,
  type QueryConstraint,
  type Transaction,
  type WriteBatch,
} from 'firebase/firestore'
import { auth, db } from '../../lib/firebase'
import {
  allGroupThreads,
  groupMember,
  groupMessage,
  groupMessages,
  sanctionDoc,
  thread,
  threadMessages,
  threads,
} from '../../lib/firestore/paths'
import type { AccountMode } from '../../types'
import type { Action, ThreadQuery, ThreadService, Viewer } from './types'
import { changeThread, visible } from './threadMutation'
import { compactContext } from './threadContext'

function viewerUid() {
  const user = auth.currentUser
  if (!user?.emailVerified) throw new Error('Verifikasi email kamu dulu.')
  return user.uid
}

const audience = (mode: AccountMode) => where('audience', 'in', ['all', mode])
function listQuery({ mode, uid }: Viewer, q: ThreadQuery) {
  const base = q.kind === 'followed' ? allGroupThreads() : threads(q.groupId)
  const filters: QueryConstraint[] = [audience(mode)]
  if (q.kind === 'followed' || (q.kind === 'group' && q.options.filter === 'following'))
    filters.push(where('followerUids', 'array-contains', uid))
  if (q.kind === 'detail') filters.push(where(documentId(), '==', q.threadId))
  if (q.kind === 'chat') filters.push(where('rootCreatedAt', '>=', q.since))
  if (q.kind === 'group') {
    const { status, cursor } = q.options
    if (status) filters.push(where('status', '==', status))
    filters.push(orderBy('createdAt', 'desc'), orderBy(documentId(), 'desc'))
    if (cursor) filters.push(startAfter(cursor.createdAt, cursor.id))
    filters.push(limit(50))
  }
  return query(base, ...filters)
}
function repliesQuery(mode: AccountMode, groupId: string, id: string, size: number) {
  return query(
    threadMessages(groupId, id),
    audience(mode),
    orderBy('createdAt'),
    orderBy(documentId()),
    limitToLast(size),
  )
}

/** Jalur batch hanya untuk dokumen GlooAI baru. Pemanggil memiliki commit batch. */
async function mutate(groupId: string, id: string, action: Action, batch?: WriteBatch) {
  if (action.type === 'create' && action.input.rootMessage && !batch) {
    throw new Error('Gunakan batch untuk menulis jawaban GlooAI dan utas bersamaan.')
  }
  const uid = viewerUid()
  const ref = thread(groupId, id)
  const replies = threadMessages(groupId, id)
  const newReply = doc(replies)
  async function write(tx?: Transaction) {
    const read: typeof getDoc = tx ? tx.get.bind(tx) : getDoc
    const [membership, restriction, existing] = await Promise.all([
      read(groupMember(groupId, uid)),
      read(sanctionDoc(uid)),
      read(ref),
    ])
    const member = membership.data()
    if (!member || member.uid !== uid) throw new Error('Kamu belum menjadi anggota grup ini.')
    const current = existing.data()
    const root =
      action.type === 'start' || (action.type === 'create' && !action.input.rootMessage)
        ? (await read(groupMessage(groupId, id))).data()
        : undefined
    const target =
      action.type === 'delete' ? (await read(doc(replies, action.messageId))).data() : undefined
    const result = changeThread(
      {
        member,
        sanction: restriction.data() ?? null,
        current,
        root,
        target,
        groupId,
        id,
        replyId: newReply.id,
        now: Timestamp.now(),
      },
      action,
    )
    if (viewerUid() !== uid) throw new Error('Akun aktif berubah.')
    const stamp = serverTimestamp()
    const isReply = action.type === 'start' || action.type === 'reply'
    const changes = {
      ...result.thread,
      ...(!current ? { createdAt: stamp } : {}),
      ...(action.type === 'create' && action.input.rootMessage ? { rootCreatedAt: stamp } : {}),
      ...(isReply ? { lastReplyAt: stamp } : {}),
    }
    if (result.thread !== current) {
      if (tx) tx.set(ref, changes)
      else if (batch) batch.set(ref, changes)
      else throw new Error('Penulisan utas belum siap.')
    }
    if (result.reply && tx) {
      if (action.type === 'delete')
        tx.update(doc(replies, action.messageId), {
          deletedAt: stamp,
          deletedBy: uid,
          deletedByRole: 'admin',
          pinned: false,
          ...(target && 'text' in target ? { text: '' } : {}),
        })
      else tx.set(newReply, { ...result.reply, createdAt: stamp })
    }
  }
  if (batch) {
    if (action.type !== 'create') throw new Error('Batch hanya untuk pembuatan utas GlooAI.')
    return write()
  }
  return runTransaction(db, write)
}

/** Implementasi realtime. Waktu kejadian selalu berasal dari server. */
export const firestoreThreads: ThreadService = {
  mutate,
  watchThreads: (viewer, q) => (next, error) =>
    onSnapshot(
      listQuery(viewer, q),
      (snapshot) => next(snapshot.docs.map((d) => d.data({ serverTimestamps: 'estimate' }))),
      error,
    ),
  watchOrigins:
    ({ mode }, groupId, rootId, questionId) =>
    (next, error) =>
      onSnapshot(
        query(
          groupMessages(groupId),
          audience(mode),
          where(documentId(), 'in', questionId ? [rootId, questionId] : [rootId]),
        ),
        (snapshot) => next(snapshot.docs.map((d) => d.data({ serverTimestamps: 'estimate' }))),
        error,
      ),
  watchReplies:
    ({ mode }, groupId, id, size) =>
    (next, error) =>
      onSnapshot(
        repliesQuery(mode, groupId, id, size),
        (snapshot) => next(snapshot.docs.map((d) => d.data({ serverTimestamps: 'estimate' }))),
        error,
      ),
  async context(groupId, id, size) {
    const uid = viewerUid()
    const mode = (await getDoc(groupMember(groupId, uid))).data()?.accountMode
    if (!mode) throw new Error('Kamu belum menjadi anggota grup ini.')
    const read = async (messageId: string) => {
      const result = await getDocs(
        query(groupMessages(groupId), audience(mode), where(documentId(), '==', messageId)),
      )
      return result.docs[0]?.data()
    }
    const current = (
      await getDocs(listQuery({ uid, mode }, { kind: 'detail', groupId, threadId: id }))
    ).docs[0]?.data()
    if (
      !current ||
      current.groupId !== groupId ||
      current.rootMessageId !== id ||
      !visible(current, mode)
    )
      throw new Error('Utas tidak tersedia.')
    const [root, question, items] = await Promise.all([
      read(id),
      current.contextMessageId ? read(current.contextMessageId) : undefined,
      getDocs(repliesQuery(mode, groupId, id, size)),
    ])
    if (viewerUid() !== uid) throw new Error('Akun aktif berubah.')
    return compactContext(
      mode,
      current,
      root,
      question,
      items.docs.map((d) => d.data()),
    )
  },
}
