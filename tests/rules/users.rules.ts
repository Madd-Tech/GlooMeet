import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Firestore,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

// Security rules blok users (Batch 1). Jalankan: npm run test:rules
// Semua data di sini sintetis dan hanya ada di emulator.

let env: RulesTestEnvironment

/** 'YYYY-MM-DD' kira-kira `years` tahun + 100 hari lalu, supaya usia tetap jelas. */
function birthDateYearsAgo(years: number): string {
  const d = new Date()
  d.setUTCFullYear(d.getUTCFullYear() - years)
  d.setUTCDate(d.getUTCDate() - 100)
  return d.toISOString().slice(0, 10)
}

const EMAIL = { rizky: 'rizky@example.com', nabila: 'nabila@example.com', dimas: 'dimas@example.com' }

/** Profil baru seperti yang ditulis createUserProfile di akhir Onboarding. */
function newProfile(uid: string, mode: 'adult' | 'student', patch: Record<string, unknown> = {}) {
  const student = mode === 'student'
  return {
    uid,
    displayName: student ? 'Nabila' : 'Rizky',
    birthDate: birthDateYearsAgo(student ? 17 : 20),
    educationLevel: student ? 'sma_smk' : 'university',
    interests: ['Fisika', 'Basis Data'],
    accountMode: mode,
    emailVerified: true,
    onboardingCompleted: true,
    consents: {
      terms: { granted: true, updatedAt: serverTimestamp() },
      privacy: { granted: true, updatedAt: serverTimestamp() },
      activity: { granted: false, updatedAt: serverTimestamp() },
    },
    ...(student ? { parentEmail: 'ibu.nabila@example.com', parentConsentStatus: 'pending' } : {}),
    privacy: { discoverable: true, visibleStats: ['totalSessions', 'weeklyStreak'] },
    googleConnected: false,
    createdAt: serverTimestamp(),
    ...patch,
  }
}

/** Profil tersimpan (untuk data awal, ditulis tanpa rules). */
function storedProfile(uid: string, mode: 'adult' | 'student', patch: Record<string, unknown> = {}) {
  const now = Timestamp.now()
  return newProfile(uid, mode, {
    consents: {
      terms: { granted: true, updatedAt: now },
      privacy: { granted: true, updatedAt: now },
    },
    createdAt: now,
    ...patch,
  })
}

function as(uid: string, email: string, verified = true): Firestore {
  return env.authenticatedContext(uid, { email, email_verified: verified }).firestore() as unknown as Firestore
}

async function seed(profiles: Record<string, ReturnType<typeof storedProfile>>) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore() as unknown as Firestore
    for (const [uid, data] of Object.entries(profiles)) await setDoc(doc(db, 'users', uid), data)
  })
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-gloomeet',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})

beforeEach(async () => {
  await env.clearFirestore()
})

afterAll(async () => {
  await env?.cleanup()
})

describe('users: create', () => {
  it('membuat profil sendiri (dewasa) lulus', async () => {
    const db = as('rizky', EMAIL.rizky)
    await assertSucceeds(setDoc(doc(db, 'users/rizky'), newProfile('rizky', 'adult')))
  })

  it('membuat profil sendiri (pelajar, orang tua pending) lulus', async () => {
    const db = as('nabila', EMAIL.nabila)
    await assertSucceeds(setDoc(doc(db, 'users/nabila'), newProfile('nabila', 'student')))
  })

  it('membuat profil orang lain gagal', async () => {
    const db = as('rizky', EMAIL.rizky)
    await assertFails(setDoc(doc(db, 'users/dimas'), newProfile('dimas', 'adult')))
  })

  it('tanpa login atau email belum terverifikasi gagal', async () => {
    const anon = env.unauthenticatedContext().firestore() as unknown as Firestore
    await assertFails(setDoc(doc(anon, 'users/rizky'), newProfile('rizky', 'adult')))
    const unverified = as('rizky', EMAIL.rizky, false)
    await assertFails(setDoc(doc(unverified, 'users/rizky'), newProfile('rizky', 'adult')))
  })

  it('interests 6 tag gagal, 0 tag juga gagal', async () => {
    const db = as('rizky', EMAIL.rizky)
    const six = ['Fisika', 'Kimia', 'Biologi', 'Python', 'Excel', 'Pajak']
    await assertFails(setDoc(doc(db, 'users/rizky'), newProfile('rizky', 'adult', { interests: six })))
    await assertFails(setDoc(doc(db, 'users/rizky'), newProfile('rizky', 'adult', { interests: [] })))
  })

  it('usia 15 gagal', async () => {
    const db = as('nabila', EMAIL.nabila)
    await assertFails(
      setDoc(doc(db, 'users/nabila'), newProfile('nabila', 'student', { birthDate: birthDateYearsAgo(15) })),
    )
  })

  it('accountMode tidak cocok dengan usia gagal', async () => {
    const db = as('nabila', EMAIL.nabila)
    // Usia 17 tapi mengaku dewasa.
    await assertFails(
      setDoc(doc(db, 'users/nabila'), newProfile('nabila', 'adult', { birthDate: birthDateYearsAgo(17) })),
    )
  })

  it('pelajar tanpa email orang tua, atau email sama dengan email akun, gagal', async () => {
    const db = as('nabila', EMAIL.nabila)
    const { parentEmail: _p, ...noParent } = newProfile('nabila', 'student')
    void _p
    await assertFails(setDoc(doc(db, 'users/nabila'), noParent))
    await assertFails(
      setDoc(doc(db, 'users/nabila'), newProfile('nabila', 'student', { parentEmail: 'Nabila@Example.com' })),
    )
    await assertFails(
      setDoc(doc(db, 'users/nabila'), newProfile('nabila', 'student', { parentConsentStatus: 'approved' })),
    )
  })

  it('field tak dikenal atau onboardingCompleted false gagal', async () => {
    const db = as('rizky', EMAIL.rizky)
    await assertFails(setDoc(doc(db, 'users/rizky'), newProfile('rizky', 'adult', { statistik: { total: 99 } })))
    await assertFails(setDoc(doc(db, 'users/rizky'), newProfile('rizky', 'adult', { onboardingCompleted: false })))
  })
})

describe('users: update dan delete', () => {
  beforeEach(async () => {
    await seed({ rizky: storedProfile('rizky', 'adult'), nabila: storedProfile('nabila', 'student') })
  })

  it('mengubah accountMode sendiri gagal', async () => {
    const db = as('nabila', EMAIL.nabila)
    await assertFails(updateDoc(doc(db, 'users/nabila'), { accountMode: 'adult' }))
  })

  it('mengubah field terkunci lain gagal', async () => {
    const db = as('nabila', EMAIL.nabila)
    const ref = doc(db, 'users/nabila')
    await assertFails(updateDoc(ref, { birthDate: birthDateYearsAgo(20) }))
    await assertFails(updateDoc(ref, { parentConsentStatus: 'approved' }))
    await assertFails(updateDoc(ref, { parentEmail: 'teman@example.com' }))
    await assertFails(updateDoc(ref, { emailVerified: false }))
    await assertFails(updateDoc(ref, { createdAt: Timestamp.now() }))
    await assertFails(updateDoc(ref, { onboardingCompleted: false }))
  })

  it('interests 6 tag gagal, 3 tag lulus', async () => {
    const ref = doc(as('rizky', EMAIL.rizky), 'users/rizky')
    await assertFails(updateDoc(ref, { interests: ['a', 'b', 'c', 'd', 'e', 'f'] }))
    await assertSucceeds(updateDoc(ref, { interests: ['Fisika', 'Kimia', 'Python'] }))
  })

  it('field yang boleh diubah lulus', async () => {
    const ref = doc(as('rizky', EMAIL.rizky), 'users/rizky')
    await assertSucceeds(
      updateDoc(ref, {
        displayName: 'Rizky P.',
        institution: 'Universitas Contoh',
        privacy: { discoverable: false, visibleStats: [] },
      }),
    )
  })

  it('mengubah profil orang lain gagal', async () => {
    const db = as('rizky', EMAIL.rizky)
    await assertFails(updateDoc(doc(db, 'users/nabila'), { displayName: 'Iseng' }))
  })

  it('menghapus profil dari client gagal, termasuk milik sendiri', async () => {
    await assertFails(deleteDoc(doc(as('rizky', EMAIL.rizky), 'users/rizky')))
  })
})

describe('users: read', () => {
  beforeEach(async () => {
    await seed({
      rizky: storedProfile('rizky', 'adult'),
      dimas: storedProfile('dimas', 'adult', { displayName: 'Dimas' }),
      nabila: storedProfile('nabila', 'student'),
      putri: storedProfile('putri', 'student', { displayName: 'Putri', parentEmail: 'ayah.putri@example.com' }),
    })
  })

  it('membaca profil sendiri lulus, juga saat belum ada dan email belum terverifikasi', async () => {
    await assertSucceeds(getDoc(doc(as('rizky', EMAIL.rizky), 'users/rizky')))
    await assertSucceeds(getDoc(doc(as('baru', 'baru@example.com', false), 'users/baru')))
  })

  it('dewasa membaca profil pelajar di luar grup gagal', async () => {
    await assertFails(getDoc(doc(as('rizky', EMAIL.rizky), 'users/nabila')))
  })

  it('dewasa membaca dewasa, pelajar membaca pelajar dan dewasa lulus', async () => {
    await assertSucceeds(getDoc(doc(as('rizky', EMAIL.rizky), 'users/dimas')))
    await assertSucceeds(getDoc(doc(as('nabila', EMAIL.nabila), 'users/putri')))
    await assertSucceeds(getDoc(doc(as('nabila', EMAIL.nabila), 'users/rizky')))
  })

  it('belum punya profil, belum login, atau belum verifikasi tidak bisa membaca profil orang lain', async () => {
    await assertFails(getDoc(doc(as('baru', 'baru@example.com'), 'users/rizky')))
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore() as unknown as Firestore, 'users/rizky')))
    await assertFails(getDoc(doc(as('dimas', EMAIL.dimas, false), 'users/rizky')))
  })
})
