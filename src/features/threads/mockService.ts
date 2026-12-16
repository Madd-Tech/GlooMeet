import { Timestamp } from 'firebase/firestore'
import type { GroupsService, GroupMemberDoc, JoinBlockers } from '../groups/types'
import { compareMessages } from '../groups/chat/messageGrouping'
import type { Subscribe } from '../groups/useWatch'
import { createThreadData } from './mockData'
import { changeThread, visible } from './threadMutation'
import { compactContext } from './threadContext'
import type { ThreadService } from './types'

function first<T>(subscribe: Subscribe<T>) {
  return new Promise<T>((resolve, reject) => {
    const stop = subscribe(
      (value) => {
        resolve(value)
        queueMicrotask(() => stop())
      },
      (err) => {
        reject(err)
        queueMicrotask(() => stop())
      },
    )
  })
}

/** Penyimpanan per sesi DEV. Keanggotaan, sanksi dan pesan asli dibaca dari service grup dummy B. */
export function createMockThreads(
  groups: GroupsService,
  getUid: () => string,
  clock: () => number = Date.now,
): ThreadService {
  const { entries, extra } = createThreadData(clock())
  const listeners = new Set<() => void>()
  let sequence = 0
  function watch<T>(read: () => T): Subscribe<T> {
    return (next) => {
      const emit = () => next(read())
      listeners.add(emit)
      queueMicrotask(() => {
        if (listeners.has(emit)) emit()
      })
      return () => listeners.delete(emit)
    }
  }
  const find = (group: string, id: string) =>
    entries.find((e) => e.thread.groupId === group && e.thread.id === id)
  async function membership(group: string) {
    const uid = getUid()
    const member = await first<GroupMemberDoc | null>((next, error) =>
      groups.watchMember(group, uid, next, error),
    )
    if (!member) throw new Error('Kamu belum menjadi anggota grup ini.')
    return member
  }
  async function message(group: string, id: string) {
    return extra.get(group + '/' + id) ?? (await groups.getMessageContext(group, id, 0, 0))[0]
  }
  return {
    mockOrigins: (group) =>
      [...extra].flatMap(([path, m]) => (path.startsWith(group + '/') ? [m] : [])),
    async mutate(groupId, id, action) {
      const member = await membership(groupId)
      const { sanction } = await first<JoinBlockers>((next, error) =>
        groups.watchJoinBlockers(groupId, member.uid, next, error),
      )
      const root =
        action.type === 'start' || (action.type === 'create' && !action.input.rootMessage)
          ? await message(groupId, id)
          : undefined
      const now = Timestamp.fromMillis(clock())
      const entry = find(groupId, id)
      const target =
        action.type === 'delete' ? entry?.replies.find((m) => m.id === action.messageId) : undefined
      const result = changeThread(
        {
          groupId,
          id,
          member,
          sanction,
          current: entry?.thread,
          root,
          target,
          now,
          replyId: 'reply-' + ++sequence,
        },
        action,
      )
      if (action.type === 'create' && action.input.rootMessage) {
        extra.set(groupId + '/' + id, {
          ...action.input.rootMessage,
          id,
          type: 'glooai',
          senderId: 'glooai',
          createdAt: now,
          steps: [],
          agentRunId: 'mock-' + id,
        })
      }
      const replies = entry?.replies ?? []
      if (result.reply) {
        if (target) replies[replies.indexOf(target)] = result.reply
        else replies.push(result.reply)
      }
      if (entry) entry.thread = result.thread
      else entries.push({ thread: result.thread, replies })
      for (const emit of listeners) emit()
    },
    watchThreads: ({ uid, mode }, q) =>
      watch(() => {
        const rows = entries
          .map((e) => e.thread)
          .filter(
            (t) =>
              visible(t, mode) &&
              (q.kind === 'followed' ? t.followerUids.includes(uid) : t.groupId === q.groupId),
          )
        if (q.kind === 'detail') return rows.filter((t) => t.id === q.threadId)
        if (q.kind === 'chat')
          return rows.filter((t) => t.rootCreatedAt.valueOf() >= q.since.valueOf())
        if (q.kind === 'followed') return rows
        const { filter, status, cursor } = q.options
        return rows
          .filter(
            (t) =>
              (filter === 'all' || t.followerUids.includes(uid)) &&
              (!status || status === t.status) &&
              (!cursor || compareMessages(t, cursor) < 0),
          )
          .sort((a, b) => compareMessages(b, a))
          .slice(0, 50)
      }),
    watchOrigins:
      ({ mode }, group, id, ...otherIds) =>
      (next, error) => {
        let version = 0
        const refresh = () => {
          const current = ++version
          Promise.all([
            message(group, id),
            ...otherIds.map((otherId) => message(group, otherId)),
          ]).then(
            (rows) => {
              if (current === version) next(rows.filter((m) => m && visible(m, mode)))
            },
            (e) => {
              if (current === version) error(e)
            },
          )
        }
        const stop = groups.watchMessages(group, { mode }, refresh, error)
        return () => {
          version++
          stop()
        }
      },
    watchReplies: ({ mode }, group, id, size) =>
      watch(
        () =>
          find(group, id)
            ?.replies.filter((m) => visible(m, mode))
            .slice(-size) ?? [],
      ),
    async context(group, id, size) {
      const { accountMode } = await membership(group)
      const entry = find(group, id)
      if (!entry || !visible(entry.thread, accountMode)) throw new Error('Utas tidak tersedia.')
      const { thread, replies } = entry
      const [root, question] = await Promise.all([
        message(group, id),
        thread.contextMessageId ? message(group, thread.contextMessageId) : undefined,
      ])
      return compactContext(
        accountMode,
        thread,
        root,
        question,
        replies.filter((m) => visible(m, accountMode)).slice(-size),
      )
    },
  }
}
