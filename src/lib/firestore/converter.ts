import type {
  DocumentData,
  FirestoreDataConverter,
  QueryDocumentSnapshot,
  SnapshotOptions,
} from 'firebase/firestore'

/** Tipe dokumen setelah dibaca: selalu punya `id` (= id dokumen Firestore). */
export type WithId<T> = T & { id: string }

function isPlainObject(v: unknown): v is Record<string, unknown> {
  if (v === null || typeof v !== 'object') return false
  const proto = Object.getPrototypeOf(v)
  return proto === Object.prototype || proto === null
}

/**
 * Membuang field bernilai undefined secara rekursif (Firestore menolaknya).
 * Hanya objek polos dan array yang ditelusuri; Timestamp, FieldValue
 * (serverTimestamp, increment, ...) dan DocumentReference dibiarkan apa adanya.
 */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.filter((v) => v !== undefined).map((v) => stripUndefined(v)) as T
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) out[k] = stripUndefined(v)
    }
    return out as T
  }
  return value
}

/**
 * Converter generik untuk `withConverter`.
 * - Baca: menyisipkan id dokumen ke field `id`.
 * - Tulis: membuang field `id` dan semua field undefined.
 *
 * @example
 * const ref = doc(db, 'groups', groupId).withConverter(converter<Group>())
 */
export function converter<T extends object>(): FirestoreDataConverter<WithId<T>, DocumentData> {
  return {
    toFirestore(model: object): DocumentData {
      const { id: _omit, ...rest } = model as { id?: unknown } & Record<string, unknown>
      void _omit
      return stripUndefined(rest)
    },
    fromFirestore(snapshot: QueryDocumentSnapshot, options?: SnapshotOptions): WithId<T> {
      return { ...(snapshot.data(options) as T), id: snapshot.id }
    },
  }
}
