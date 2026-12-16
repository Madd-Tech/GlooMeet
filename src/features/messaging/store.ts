import {
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  writeBatch,
  type CollectionReference,
  type DocumentReference,
  type QueryConstraint,
  type WithFieldValue,
  type WriteBatch,
} from 'firebase/firestore'
import { auth, db } from '../../lib/firebase'
import { getMockUser, isMockAuth, mockStatus } from '../auth/mockUsers'
import { isMockGroupData } from '../groups/service'
import type { Subscribe } from '../groups/useWatch'
import { now } from '../sessions/clock'
import { seedMessages } from '../directMessages/mockData'
import { seedNotifications } from '../notifications/mockData'

/** Semua aksi memakai identitas aktif. Jangan pernah menulis ke Firestore dari sesi auth tiruan. */
export function actor() {
  if (isMockAuth) {
    if (!isMockGroupData || mockStatus() !== 'ready')
      throw Error('Gunakan akun terverifikasi untuk mengirim pesan.')
    return getMockUser().profile
  }
  const user = auth.currentUser
  if (!user?.emailVerified) throw Error('Verifikasi email kamu dulu.')
  return user
}

export interface Writer {
  set<T>(ref: DocumentReference<T>, data: WithFieldValue<T>): void
  delete<T>(ref: DocumentReference<T>): void
}
export interface Unit extends Writer {
  read<T>(ref: DocumentReference<T>): Promise<T | undefined>
}
export interface MessagingStore {
  stamp: () => Timestamp | ReturnType<typeof serverTimestamp>
  atomic<T>(fn: (unit: Unit) => Promise<T>): Promise<T>
  batch(fn: (unit: Writer) => void, external?: WriteBatch): Promise<void>
  watch<T>(
    ref: CollectionReference<T>,
    constraints: QueryConstraint[],
    filter?: (x: T) => boolean,
  ): Subscribe<T[]>
  one<T>(ref: DocumentReference<T>): Subscribe<T | null>
  list<T>(ref: CollectionReference<T>): Promise<T[]>
  read: Unit['read']
}

const remote: MessagingStore = {
  stamp: serverTimestamp,
  atomic: (fn) =>
    runTransaction(db, (tx) =>
      fn({
        read: async (ref) => (await tx.get(ref)).data(),
        set: (ref, data) => tx.set(ref, data),
        delete: (ref) => tx.delete(ref),
      }),
    ),
  async batch(fn, external) {
    const batch = external ?? writeBatch(db)
    fn(batch)
    if (!external) await batch.commit()
  },
  watch:
    (ref, filters, allow = () => true) =>
    (next, error) =>
      onSnapshot(
        query(ref, ...filters),
        (s) => next(s.docs.map((d) => d.data({ serverTimestamps: 'estimate' })).filter(allow)),
        error,
      ),
  one: (ref) => (next, error) =>
    onSnapshot(ref, (s) => next(s.data({ serverTimestamps: 'estimate' }) ?? null), error),
  list: async (ref) => (await getDocs(ref)).docs.map((d) => d.data()),
  read: async (ref) => (await getDoc(ref)).data(),
}

/** Map per sesi DEV. Serialisasi aksi dan terbitkan satu snapshot setelah seluruh aksi berhasil. */
export function createMemoryStore(): MessagingStore {
  const data = new Map<string, unknown>()
  const listeners = new Set<() => void>()
  let tail = Promise.resolve()
  function writer(map: Map<string, unknown>): Unit {
    return {
      read: async <T>(ref: DocumentReference<T>) => map.get(ref.path) as T | undefined,
      set: (ref, body) => map.set(ref.path, Object.assign({}, body, { id: ref.id })),
      delete: (ref) => map.delete(ref.path),
    }
  }
  const seed = writer(data)
  seedMessages(seed, now())
  seedNotifications(seed, now())
  function rows<T>(ref: CollectionReference<T>) {
    const prefix = ref.path + '/'
    return [...data]
      .filter(([p]) => p.startsWith(prefix) && !p.slice(prefix.length).includes('/'))
      .map(([, v]) => v as T)
  }
  function subscribe<T>(read: () => T): Subscribe<T> {
    return (next, error) => {
      const emit = () => {
        try {
          next(read())
        } catch (e) {
          error(e as Error)
        }
      }
      listeners.add(emit)
      emit()
      return () => listeners.delete(emit)
    }
  }
  function atomic<T>(fn: (unit: Unit) => Promise<T>) {
    const op = tail.then(async () => {
      const draft = new Map(data)
      const result = await fn(writer(draft))
      data.clear()
      draft.forEach((v, k) => data.set(k, v))
      listeners.forEach((emit) => emit())
      return result
    })
    tail = op.then(
      () => {},
      () => {},
    )
    return op
  }
  return {
    stamp: () => Timestamp.fromMillis(now()),
    atomic,
    batch: (fn) => atomic(async (unit) => fn(unit)),
    watch: (ref, _filters, allow = () => true) => subscribe(() => rows(ref).filter(allow)),
    one: <T>(ref: DocumentReference<T>) =>
      subscribe(() => (data.get(ref.path) as T | undefined) ?? null),
    list: async (ref) => rows(ref),
    read: seed.read,
  }
}
export const store = isMockGroupData ? createMemoryStore() : remote

/** Referensi otomatis tanpa pengiriman jaringan. */
export function newItem<T>(collection: CollectionReference<T>) {
  return doc(collection)
}
