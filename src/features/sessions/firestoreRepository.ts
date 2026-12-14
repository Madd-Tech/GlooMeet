import {
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  runTransaction,
  writeBatch,
  serverTimestamp,
  deleteField,
  Timestamp,
  type DocumentReference,
} from 'firebase/firestore'
import { auth, db } from '../../lib/firebase'
import {
  session,
  sessions,
  sessionAttendance,
  sessionAttendanceCol,
  groupDoc,
  groupMember,
  groupMessage,
  userDoc,
  chatDoc,
} from '../../lib/firestore/paths'
import type { SessionRepository } from './sessionRepository'
import type { QueryOptions, Viewer } from './sessionTypes'
import { extendConfirmation } from './confirmationExtension'

function schedule(q: QueryOptions) {
  return query(
    sessions(),
    ...(q.parent
      ? [where('parent.kind', '==', q.parent.kind), where('parent.id', '==', q.parent.id)]
      : [where('goingUids', 'array-contains', q.uid)]),
    where('startAt', '>=', Timestamp.fromMillis(q.from)),
    ...(q.to === undefined ? [] : [where('startAt', '<', Timestamp.fromMillis(q.to))]),
    orderBy('startAt'),
  )
}
async function read<T>(ref: DocumentReference<T>) {
  const value = (await getDoc(ref)).data()
  if (!value) throw Error('Data tidak ditemukan.')
  return value
}
function currentUid() {
  const user = auth.currentUser
  if (!user?.emailVerified) throw Error('Verifikasi email kamu terlebih dahulu.')

  return user.uid
}
export const firestoreRepository: SessionRepository = {
  viewer: async (): Promise<Viewer> => read(userDoc(currentUid())),
  newId: () => doc(sessions()).id,
  async context(parent) {
    if (parent.kind === 'group') {
      const [group, membership] = await Promise.all([
        read(groupDoc(parent.id)),
        read(groupMember(parent.id, currentUid())),
      ])
      return { ...parent, group, membership }
    }
    const chat = await read(chatDoc(parent.id))
    return {
      ...parent,
      participants: await Promise.all(chat.participantIds.map((uid) => read(userDoc(uid)))),
    }
  },
  async create(s, message) {
    const batch = writeBatch(db)
    batch.set(session(s.id), { ...s, createdAt: serverTimestamp() })
    if (message) {
      batch.set(groupMessage(s.parent.id, message.id), { ...message, createdAt: serverTimestamp() })
      batch.update(groupDoc(s.parent.id), { lastActivityAt: serverTimestamp() })
    }
    await batch.commit()
  },
  async change(id, uid, apply) {
    const me = currentUid()
    await runTransaction(db, async (tx) => {
      const ref = session(id),
        s = (await tx.get(ref)).data()
      if (!s) throw Error('Sesi tidak ditemukan.')
      const existing = uid ? (await tx.get(sessionAttendance(id, uid))).data() : undefined
      const capacity =
        s.parent.kind === 'group' && !uid
          ? ((await tx.get(groupDoc(s.parent.id))).data()?.capacity ?? 0)
          : 2
      let name: string | undefined
      if (uid) {
        if (uid !== me) {
          if (s.hostId !== me) throw Error('Hanya host yang bisa menandai peserta.')
          const member =
            s.parent.kind === 'group'
              ? (await tx.get(groupMember(s.parent.id, uid))).exists()
              : (await tx.get(chatDoc(s.parent.id))).data()?.participantIds.includes(uid)
          if (!member) throw Error('Peserta tidak ditemukan.')
        }
        name = (await tx.get(userDoc(uid))).data()?.displayName
        if (!name) throw Error('Profil tidak ditemukan.')
      }
      const result = apply(s, existing, capacity, name)
      if (result.patch) {
        const patch = Object.fromEntries(
          Object.entries(result.patch).map(([k, v]) => [k, v === undefined ? deleteField() : v]),
        )
        tx.update(ref, patch)
      }
      if (result.attendance)
        tx.set(sessionAttendance(id, result.attendance.uid), {
          ...result.attendance,
          id: result.attendance.uid,
          checkedInAt: serverTimestamp(),
        })
    })
  },
  async confirm(id, uid, apply) {
    const [s, rows] = await Promise.all([read(session(id)), getDocs(sessionAttendanceCol(id))])
    const patch = apply(
      s,
      rows.docs.map((d) => d.data()),
    )
    const batch = writeBatch(db)
    batch.update(sessionAttendance(id, uid), { ...patch, confirmedAt: serverTimestamp() })
    await extendConfirmation(batch, s, patch.confirmedUids, uid)
    await batch.commit()
  },
  list: async (q) => (await getDocs(schedule(q))).docs.map((d) => d.data()),
  watch:
    (id) =>
    ({ next, error }) =>
      onSnapshot(session(id), (d) => next(d.data() ?? null), error),
  watchMine:
    (id, uid) =>
    ({ next, error }) =>
      onSnapshot(sessionAttendance(id, uid), (d) => next(d.data() ?? null), error),
  watchAttendance:
    (id) =>
    ({ next, error }) =>
      onSnapshot(sessionAttendanceCol(id), (rows) => next(rows.docs.map((d) => d.data())), error),
  watchList:
    (q) =>
    ({ next, error }) =>
      onSnapshot(schedule(q), (rows) => next(rows.docs.map((d) => d.data())), error),
}
