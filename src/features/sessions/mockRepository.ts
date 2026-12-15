import type { SessionMessage } from '../../types'
import type { SessionRepository, Subscription } from './sessionRepository'
import type { QueryOptions, Viewer } from './sessionTypes'
import { mockData } from './mockData'

export function mockRepository(viewer: Viewer, base?: number) {
  const { sessions, attendance, group, people } = mockData(viewer, base)
  const messages = new Map<string, SessionMessage>()
  const listeners = new Set<() => void>()
  let lastActivityAt: SessionMessage['createdAt'] | undefined
  const notify = () => listeners.forEach((fn) => fn())
  function listen<T>(read: () => T): Subscription<T> {
    return ({ next }) => {
      const send = () => next(read())
      listeners.add(send)
      send()
      return () => {
        listeners.delete(send)
      }
    }
  }
  function get(id: string) {
    const s = sessions.get(id)
    if (!s) throw Error('Sesi tidak ditemukan.')
    return s
  }
  function list(q: QueryOptions) {
    return [...sessions.values()]
      .filter(
        (s) =>
          s.startAt.toMillis() >= q.from &&
          s.startAt.toMillis() < (q.to ?? Infinity) &&
          (q.parent
            ? s.parent.kind === q.parent.kind && s.parent.id === q.parent.id
            : s.goingUids.includes(q.uid)),
      )
      .sort((a, b) => a.startAt.toMillis() - b.startAt.toMillis())
  }
  const records = (id: string) => [...(attendance.get(id)?.values() ?? [])]
  const repo: SessionRepository = {
    viewer: () => viewer,
    newId: () => crypto.randomUUID(),
    async context(parent) {
      if (parent.id !== group.id) throw Error('Gunakan ID contoh untuk data lokal.')
      return parent.kind === 'group'
        ? { ...parent, group, membership: { uid: viewer.uid, role: 'owner' } }
        : { ...parent, participants: people.slice(0, 2) }
    },
    async create(s, message) {
      sessions.set(s.id, s)
      attendance.set(s.id, new Map())
      if (message) {
        messages.set(message.id, message)
        lastActivityAt = message.createdAt
      }
      notify()
    },
    async change(id, uid, apply) {
      const s = get(id),
        rows = attendance.get(id)!
      const name = (s.parent.kind === 'chat' ? people.slice(0, 2) : people).find(
        (p) => p.uid === uid,
      )?.displayName
      const result = apply(s, uid ? rows.get(uid) : undefined, group.capacity, name)
      if (result.patch) sessions.set(id, { ...s, ...result.patch })
      if (result.attendance) rows.set(result.attendance.uid, result.attendance)
      notify()
    },
    async confirm(id, uid, apply) {
      const patch = apply(get(id), records(id))
      const rows = attendance.get(id)!
      rows.set(uid, { ...rows.get(uid)!, ...patch })
      notify()
    },
    list: async (q) => list(q),
    watch: (id) => listen(() => sessions.get(id) ?? null),
    watchMine: (id, uid) => listen(() => attendance.get(id)?.get(uid) ?? null),
    watchAttendance: (id) => listen(() => records(id)),
    watchList: (q) => listen(() => list(q)),
  }
  return {
    ...repo,
    messages,
    get lastActivityAt() {
      return lastActivityAt
    },
  }
}
