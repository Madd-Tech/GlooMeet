import { Timestamp } from 'firebase/firestore'
import type { User } from 'firebase/auth'
import { dayKey } from '../../lib/date'
import type { UserProfile } from '../../types'

/**
 * Mode dummy: AuthProvider tidak memanggil Firebase Auth/Firestore dan langsung
 * memakai salah satu user contoh di bawah dengan status 'ready'.
 * Aktif hanya saat `npm run dev` dengan `VITE_USE_MOCK_AUTH=true` di `.env.local`.
 */
export const isMockAuth = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK_AUTH === 'true'

export type MockUserKey = 'adult' | 'student'

export interface MockUser {
  key: MockUserKey
  /** Label singkat untuk badge "Mode dummy". */
  label: string
  profile: UserProfile
  /** Hanya field dasar (uid, email, displayName, emailVerified) dan method no-op. */
  firebaseUser: User
}

/** Tanggal 'YYYY-MM-DD' (WIB) `years` tahun + 100 hari sebelum hari ini, supaya usia contoh tetap. */
function birthDateYearsAgo(years: number, now = Date.now()): string {
  const [y, m, d] = dayKey(now).split('-').map(Number)
  return new Date(Date.UTC(y - years, m - 1, d - 100)).toISOString().slice(0, 10)
}

const CREATED_AT = Timestamp.fromDate(new Date('2026-08-01T09:00:00+07:00'))
const granted = { granted: true, updatedAt: CREATED_AT }

function fakeFirebaseUser(profile: UserProfile, email: string): User {
  const user = {
    uid: profile.uid,
    email,
    emailVerified: true,
    displayName: profile.displayName,
    photoURL: profile.photoURL ?? null,
    phoneNumber: null,
    isAnonymous: false,
    providerId: 'firebase',
    providerData: [],
    metadata: {},
    tenantId: null,
    refreshToken: 'mock',
    reload: async () => {},
    getIdToken: async () => 'mock-token',
    toJSON: () => ({ uid: profile.uid, email }),
  }
  return user as unknown as User
}

function makeAdult(): MockUser {
  const profile: UserProfile = {
    uid: 'mock-adult-rizky',
    displayName: 'Rizky Pratama',
    birthDate: birthDateYearsAgo(21),
    educationLevel: 'university',
    institution: 'Universitas Contoh',
    interests: ['Kalkulus', 'Pemrograman', 'Statistika'],
    accountMode: 'adult',
    emailVerified: true,
    onboardingCompleted: true,
    consents: { terms: granted, privacy: granted, aiProcessing: granted },
    privacy: { discoverable: true, visibleStats: ['totalSessions', 'weeklyStreak'] },
    googleConnected: false,
    createdAt: CREATED_AT,
  }
  return {
    key: 'adult',
    label: 'Dewasa',
    profile,
    firebaseUser: fakeFirebaseUser(profile, 'rizky.pratama@example.com'),
  }
}

function makeStudent(): MockUser {
  const profile: UserProfile = {
    uid: 'mock-student-nabila',
    displayName: 'Nabila Putri',
    birthDate: birthDateYearsAgo(17),
    educationLevel: 'sma_smk',
    institution: 'SMA Contoh',
    interests: ['Biologi', 'Bahasa Inggris'],
    accountMode: 'student',
    emailVerified: true,
    onboardingCompleted: true,
    consents: { terms: granted, privacy: granted },
    parentEmail: 'orang.tua.nabila@example.com',
    parentConsentStatus: 'approved',
    privacy: { discoverable: true, visibleStats: ['totalSessions'] },
    googleConnected: false,
    createdAt: CREATED_AT,
  }
  return {
    key: 'student',
    label: 'Pelajar',
    profile,
    firebaseUser: fakeFirebaseUser(profile, 'nabila.putri@example.com'),
  }
}

/** User contoh. Pilih lewat `VITE_MOCK_USER=adult|student` (default: adult). */
export function getMockUser(key: string | undefined = import.meta.env.VITE_MOCK_USER): MockUser {
  return key === 'student' ? makeStudent() : makeAdult()
}

/** Status yang bisa dipilih untuk mode dummy lewat `VITE_MOCK_STATUS`. */
export type MockStatus = 'ready' | 'needsOnboarding' | 'unverified' | 'signedOut'

/**
 * Status mode dummy, dipilih lewat `VITE_MOCK_STATUS`:
 * - 'ready' (default): user contoh lengkap.
 * - 'needsOnboarding': user contoh tanpa profil, untuk mencoba layar Onboarding.
 *   Menyimpan profil di mode ini tidak menulis ke Firestore.
 * - 'unverified': email user contoh belum terverifikasi, untuk mencoba Cek Email.
 * - 'signedOut': mulai tanpa login, untuk mencoba Masuk, Daftar, dan Lupa Password.
 * Tombol yang memanggil Firebase (kirim ulang, kirim link reset) tetap memanggil
 * Firebase sungguhan, jadi di mode ini akan gagal atau perlu dicegat.
 */
export function mockStatus(value: string | undefined = import.meta.env.VITE_MOCK_STATUS): MockStatus {
  return value === 'needsOnboarding' || value === 'unverified' || value === 'signedOut'
    ? value
    : 'ready'
}
