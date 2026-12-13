import type { AccountMode, UserProfile } from '../types'
import { dayKey } from './date'

/**
 * Aturan akun pelajar (16–17 th) dan dewasa (18+). Semua fungsi di sini murni:
 * tidak membaca Firestore, jadi aman dipakai di halaman, hook, dan unit test.
 *
 * Mode akun diambil dari `accountMode` yang ditulis server, bukan dihitung
 * ulang dari `birthDate`. Kalau mode belum ada (profil baru, server belum
 * menulis), semua fungsi `can*` mengembalikan `false`.
 */

/** Usia minimum untuk mendaftar. */
export const MIN_AGE = 16
/** Usia mulai dianggap akun dewasa. */
export const ADULT_AGE = 18

/** Hasil penentuan mode dari usia. 'rejected' = di bawah 16 tahun, tidak boleh mendaftar. */
export type AccountModeResult = AccountMode | 'rejected'

type ProfileMode = Pick<UserProfile, 'accountMode'> | null | undefined

function modeOf(profile: ProfileMode): AccountMode | null {
  const mode = profile?.accountMode
  return mode === 'adult' || mode === 'student' ? mode : null
}

function sameKnownMode(a: ProfileMode, b: ProfileMode): boolean {
  const modeA = modeOf(a)
  return modeA !== null && modeA === modeOf(b)
}

export function isStudent(profile: ProfileMode): boolean {
  return modeOf(profile) === 'student'
}

export function isAdult(profile: ProfileMode): boolean {
  return modeOf(profile) === 'adult'
}

const BIRTH_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Usia dalam tahun penuh pada hari `now` menurut WIB (Asia/Jakarta).
 * Usia bertambah tepat pada tanggal ulang tahun pukul 00.00 WIB. Lahir 29 Februari:
 * di tahun bukan kabisat usia bertambah pada 1 Maret.
 *
 * @param birthDate Format 'YYYY-MM-DD' (sama dengan `UserProfile.birthDate`).
 * @throws RangeError bila format/tanggal tidak valid atau berada di masa depan.
 */
export function ageFromBirthDate(birthDate: string, now: Date | number = Date.now()): number {
  const match = BIRTH_DATE_RE.exec(birthDate)
  if (!match) throw new RangeError(`Tanggal lahir tidak valid: "${birthDate}"`)
  const [year, month, day] = match.slice(1).map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new RangeError(`Tanggal lahir tidak valid: "${birthDate}"`)
  }

  const today = dayKey(now)
  if (birthDate > today) throw new RangeError(`Tanggal lahir di masa depan: "${birthDate}"`)

  const [todayYear, todayMonth, todayDay] = today.split('-').map(Number)
  const birthdayPassed = todayMonth > month || (todayMonth === month && todayDay >= day)
  return todayYear - year - (birthdayPassed ? 0 : 1)
}

/** Di bawah 16 → 'rejected', 16–17 → 'student', 18+ → 'adult'. */
export function accountModeFromAge(age: number): AccountModeResult {
  if (!Number.isFinite(age) || age < MIN_AGE) return 'rejected'
  return age < ADULT_AGE ? 'student' : 'adult'
}

/** Pesan pribadi hanya antara dua akun dengan mode yang sama. */
export function canDirectMessage(a: ProfileMode, b: ProfileMode): boolean {
  return sameKnownMode(a, b)
}

/** Sesi 1:1 hanya antara dua akun dengan mode yang sama. */
export function canOneOnOneSession(a: ProfileMode, b: ProfileMode): boolean {
  return sameKnownMode(a, b)
}

/**
 * Apakah `target` muncul di pencarian orang/saran teman belajar milik `viewer`.
 * Syarat: bukan diri sendiri, mode akun sama, dan `target.privacy.discoverable`.
 */
export function canSeeInPeopleSearch(
  viewer: Pick<UserProfile, 'uid' | 'accountMode'> | null | undefined,
  target: Pick<UserProfile, 'uid' | 'accountMode' | 'privacy'> | null | undefined,
): boolean {
  if (!viewer || !target || viewer.uid === target.uid) return false
  return sameKnownMode(viewer, target) && target.privacy?.discoverable === true
}

/**
 * Usulan ketemuan hanya tampil ke akun dengan mode yang sama dengan pengirimnya:
 * usulan dari akun dewasa tidak tampil ke pelajar, dan sebaliknya.
 */
export function canSeeMeetupProposal(
  viewer: ProfileMode,
  senderMode: AccountMode | null | undefined,
): boolean {
  const mode = modeOf(viewer)
  return mode !== null && mode === senderMode
}
