import { getDoc, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore'
import type { WithFieldValue } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { stripUndefined } from '../../lib/firestore/converter'
import { userDoc } from '../../lib/firestore/paths'
import type { UserProfile } from '../../types'

/** Field `users/{uid}` yang hanya boleh ditulis server (lihat JSDoc `UserProfile`). */
const SERVER_FIELDS = ['accountMode', 'parentConsentStatus'] as const
/** Field yang tidak boleh diubah setelah dokumen dibuat. */
const IMMUTABLE_FIELDS = ['uid', 'birthDate', 'createdAt'] as const

type ServerField = (typeof SERVER_FIELDS)[number]
type ImmutableField = (typeof IMMUTABLE_FIELDS)[number]

/** Data untuk membuat profil. `uid` dan `createdAt` diisi otomatis; field server tidak bisa diisi. */
export type NewUserProfile = Omit<UserProfile, 'uid' | 'createdAt' | ServerField>

/** Field yang boleh diubah klien setelah profil dibuat. */
export type UserProfileUpdate = Partial<Omit<UserProfile, ImmutableField | ServerField>>

function omitKeys(data: object, keys: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(Object.entries(data).filter(([key]) => !keys.includes(key)))
}

/** Profil `users/{uid}`, atau `null` bila belum dibuat. */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(userDoc(uid))
  return snap.exists() ? snap.data() : null
}

/**
 * Membuat dokumen `users/{uid}` sekali saja. `createdAt` memakai `serverTimestamp()`.
 * Field server (`accountMode`, `parentConsentStatus`) dibuang walau ikut terkirim.
 *
 * @throws Error bila profil untuk uid ini sudah ada (supaya tidak menimpa data server).
 */
export async function createUserProfile(uid: string, data: NewUserProfile): Promise<void> {
  const payload: WithFieldValue<Omit<UserProfile, ServerField>> = {
    ...(omitKeys(data, [...SERVER_FIELDS, ...IMMUTABLE_FIELDS]) as NewUserProfile),
    uid,
    createdAt: serverTimestamp(),
  }
  const ref = userDoc(uid).withConverter(null)

  await runTransaction(db, async (tx) => {
    const existing = await tx.get(ref)
    if (existing.exists()) throw new Error(`Profil users/${uid} sudah ada`)
    tx.set(ref, stripUndefined(payload))
  })
}

/**
 * Memperbarui sebagian field profil.
 * - Field tingkat atas diganti utuh: `privacy` dan `consents` harus dikirim lengkap.
 * - Field bernilai `undefined` diabaikan (tidak menghapus field).
 * - Field server dan field tetap (`uid`, `birthDate`, `createdAt`) dibuang.
 */
export async function updateUserProfile(uid: string, partial: UserProfileUpdate): Promise<void> {
  const data = stripUndefined(omitKeys(partial, [...SERVER_FIELDS, ...IMMUTABLE_FIELDS]))
  if (Object.keys(data).length === 0) return
  await updateDoc(userDoc(uid).withConverter(null), data)
}
