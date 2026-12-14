import { accountModeFromAge, ageFromBirthDate } from '../../lib/accountRules'
import type { ConsentType, UserProfile } from '../../types'

/** Jawaban persetujuan saat membuat profil; waktu persetujuan diisi server. */
export type ConsentChoices = Partial<Record<ConsentType, boolean>>

/** Persetujuan yang wajib diberikan untuk membuat akun. */
export const REQUIRED_CONSENTS: readonly ConsentType[] = ['terms', 'privacy']

/**
 * Data untuk membuat profil. `uid` dan `createdAt` diisi otomatis.
 * `accountMode` dan `parentConsentStatus` hanya boleh ditulis di sini, sekali.
 */
export type NewUserProfile = Omit<
  UserProfile,
  'uid' | 'createdAt' | 'consents' | 'parentConsentStatus'
> & {
  consents: ConsentChoices
  /** Wajib 'pending' untuk akun pelajar, kosong untuk akun dewasa. */
  parentConsentStatus?: 'pending'
}

/**
 * Pemeriksaan sebelum menulis profil baru (security rules harus memeriksa hal yang sama):
 * - usia dari `birthDate` minimal 16 tahun dan cocok dengan `accountMode`;
 * - akun pelajar punya `parentEmail` (berbeda dari email sendiri) dan status 'pending';
 * - akun dewasa tidak membawa data orang tua;
 * - persetujuan wajib diberikan.
 *
 * @returns daftar masalah; kosong berarti boleh disimpan.
 */
export function newProfileProblems(
  data: NewUserProfile,
  ownEmail: string | null | undefined,
  now: Date | number = Date.now(),
): string[] {
  const problems: string[] = []

  let mode: ReturnType<typeof accountModeFromAge> | null = null
  try {
    mode = accountModeFromAge(ageFromBirthDate(data.birthDate, now))
  } catch {
    problems.push('birthDate tidak valid')
  }
  if (mode === 'rejected') problems.push('usia di bawah 16 tahun')
  else if (mode && mode !== data.accountMode) problems.push('accountMode tidak cocok dengan usia')

  if (data.accountMode === 'student') {
    const parent = data.parentEmail?.trim().toLowerCase()
    if (!parent) problems.push('parentEmail wajib untuk akun pelajar')
    else if (ownEmail && parent === ownEmail.trim().toLowerCase()) {
      problems.push('parentEmail sama dengan email akun')
    }
    if (data.parentConsentStatus !== 'pending') problems.push("parentConsentStatus harus 'pending'")
  } else if (data.parentEmail || data.parentConsentStatus) {
    problems.push('akun dewasa tidak membawa data orang tua')
  }

  for (const key of REQUIRED_CONSENTS) {
    if (data.consents[key] !== true) problems.push(`persetujuan ${key} wajib`)
  }
  if (data.interests.length > 5) problems.push('minat maksimal 5')

  return problems
}
