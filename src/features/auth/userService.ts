import { getDoc, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore'
import type { FieldValue } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { stripUndefined } from '../../lib/firestore/converter'
import { userDoc } from '../../lib/firestore/paths'
import type { ConsentType, UserProfile } from '../../types'
import { newProfileProblems, type ConsentChoices, type NewUserProfile } from './newProfileRules'

export type { ConsentChoices, NewUserProfile }

/**
 * Field `users/{uid}` yang setelah dibuat hanya boleh ditulis server
 * (lihat JSDoc `UserProfile`). Klien menulisnya sekali di `createUserProfile`.
 */
const SERVER_FIELDS = ['accountMode', 'parentConsentStatus'] as const
/** Field yang tidak boleh diubah setelah dokumen dibuat. */
const IMMUTABLE_FIELDS = ['uid', 'birthDate', 'createdAt'] as const

type ServerField = (typeof SERVER_FIELDS)[number]
type ImmutableField = (typeof IMMUTABLE_FIELDS)[number]

/** Field yang boleh diubah klien setelah profil dibuat. */
export type UserProfileUpdate = Partial<Omit<UserProfile, ImmutableField | ServerField>>

/** Profil sudah ada (mis. simpan sebelumnya ternyata berhasil). */
export class ProfileExistsError extends Error {
  constructor(uid: string) {
    super(`Profil users/${uid} sudah ada`)
    this.name = 'ProfileExistsError'
  }
}

function omitKeys(data: object, keys: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(Object.entries(data).filter(([key]) => !keys.includes(key)))
}

/** Profil `users/{uid}`, atau `null` bila belum dibuat. */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(userDoc(uid))
  return snap.exists() ? snap.data() : null
}

function consentRecords(choices: ConsentChoices) {
  const records: Partial<Record<ConsentType, { granted: boolean; updatedAt: FieldValue }>> = {}
  for (const [key, granted] of Object.entries(choices) as [ConsentType, boolean | undefined][]) {
    if (granted !== undefined) records[key] = { granted, updatedAt: serverTimestamp() }
  }
  return records
}

/**
 * Membuat dokumen `users/{uid}` sekali saja (di akhir Onboarding).
 * - `createdAt` dan waktu tiap persetujuan memakai `serverTimestamp()`.
 * - Data diperiksa dulu dengan `newProfileProblems` (usia, mode akun, data orang tua,
 *   persetujuan wajib). Security rules harus memeriksa hal yang sama.
 *
 * @param ownEmail email akun, untuk memastikan email orang tua berbeda.
 * @throws Error bila data tidak lolos pemeriksaan.
 * @throws ProfileExistsError bila profil untuk uid ini sudah ada.
 */
export async function createUserProfile(
  uid: string,
  data: NewUserProfile,
  ownEmail?: string | null,
): Promise<void> {
  const problems = newProfileProblems(data, ownEmail)
  if (problems.length > 0) throw new Error(`Profil tidak valid: ${problems.join('; ')}`)

  const payload = stripUndefined({
    ...omitKeys(data, ['uid', 'createdAt', 'consents']),
    consents: consentRecords(data.consents),
    uid,
    createdAt: serverTimestamp(),
  })
  const ref = userDoc(uid).withConverter(null)

  await runTransaction(db, async (tx) => {
    const existing = await tx.get(ref)
    if (existing.exists()) throw new ProfileExistsError(uid)
    tx.set(ref, payload)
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
