import { accountModeFromAge, ageFromBirthDate, type AccountModeResult } from '../../lib/accountRules'
import { dayKey } from '../../lib/date'
import type { EducationLevel } from '../../types'
import type { NewUserProfile } from '../auth/newProfileRules'
import { validateEmail } from '../auth/validation'
import { INTEREST_TAGS, MAX_INTERESTS } from './interestTags'

/**
 * State onboarding tanpa React: langkah, jawaban, validasi, perpindahan langkah,
 * dan pemulihan dari sessionStorage. Semua fungsi murni (waktu lewat `now`).
 */

export type OnboardingStep = 1 | 2 | 3 | 4
/** Sub-langkah di langkah 2: persetujuan orang tua/wali, atau layar penolakan (< 16 th). */
export type OnboardingSub = 'parent' | 'rejected' | null

export type OptionalConsentKey = 'interests' | 'activity' | 'aiProcessing' | 'notifications'

export interface OnboardingAnswers {
  consents: Record<OptionalConsentKey, boolean>
  displayName: string
  /** 'YYYY-MM-DD' atau '' */
  birthDate: string
  educationLevel: EducationLevel | ''
  institution: string
  parentEmail: string
  interests: string[]
}

export interface OnboardingState {
  step: OnboardingStep
  sub: OnboardingSub
  answers: OnboardingAnswers
}

export type OnboardingField = 'displayName' | 'birthDate' | 'educationLevel' | 'parentEmail' | 'interests'
export type OnboardingErrors = Partial<Record<OnboardingField, string>>

export const DISPLAY_NAME_MAX = 40

export function initialOnboardingState(): OnboardingState {
  return {
    step: 1,
    sub: null,
    answers: {
      consents: { interests: false, activity: false, aiProcessing: false, notifications: false },
      displayName: '',
      birthDate: '',
      educationLevel: '',
      institution: '',
      parentEmail: '',
      interests: [],
    },
  }
}

// Validasi per field

export function validateDisplayName(value: string): string | null {
  const name = value.trim()
  if (!name) return 'Isi nama panggilanmu.'
  if (name.length < 2) return 'Nama panggilan minimal 2 huruf.'
  if (name.length > DISPLAY_NAME_MAX) return `Nama panggilan maksimal ${DISPLAY_NAME_MAX} karakter.`
  return null
}

/** Tanggal lahir masuk akal: valid, tidak di masa depan, usia paling tua 100 tahun. */
export function validateBirthDate(value: string, now: Date | number): string | null {
  if (!value) return 'Isi tanggal lahirmu.'
  let age: number
  try {
    age = ageFromBirthDate(value, now)
  } catch {
    return value > dayKey(now) ? 'Tanggal lahir tidak boleh di masa depan.' : 'Tanggal lahir belum benar.'
  }
  if (age > 100) return 'Periksa lagi tahun lahirmu.'
  return null
}

export function validateEducationLevel(value: string): string | null {
  return value ? null : 'Pilih salah satu jenjang.'
}

export function validateParentEmail(value: string, ownEmail: string | null | undefined): string | null {
  if (!value.trim()) return 'Isi email orang tua atau wali.'
  const format = validateEmail(value)
  if (format) return format
  if (ownEmail && value.trim().toLowerCase() === ownEmail.trim().toLowerCase()) {
    return 'Email orang tua/wali harus berbeda dari emailmu.'
  }
  return null
}

export function validateInterests(value: string[]): string | null {
  if (value.length === 0) return 'Pilih minimal 1 minat untuk lanjut.'
  if (value.length > MAX_INTERESTS) return `Pilih maksimal ${MAX_INTERESTS} minat.`
  return null
}

/** Mode akun dari tanggal lahir, atau null bila tanggal belum valid. */
export function modeFromBirthDate(birthDate: string, now: Date | number): AccountModeResult | null {
  if (validateBirthDate(birthDate, now)) return null
  return accountModeFromAge(ageFromBirthDate(birthDate, now))
}

function pickErrors(entries: [OnboardingField, string | null][]): OnboardingErrors {
  const errors: OnboardingErrors = {}
  for (const [field, message] of entries) if (message) errors[field] = message
  return errors
}

export function profileStepErrors(a: OnboardingAnswers, now: Date | number): OnboardingErrors {
  return pickErrors([
    ['displayName', validateDisplayName(a.displayName)],
    ['birthDate', validateBirthDate(a.birthDate, now)],
    ['educationLevel', validateEducationLevel(a.educationLevel)],
  ])
}

/** Hitung ulang hanya error yang sedang tampil (error hilang begitu jawabannya benar). */
export function revalidateShownErrors(
  errors: OnboardingErrors,
  a: OnboardingAnswers,
  ownEmail: string | null | undefined,
  now: Date | number,
): OnboardingErrors {
  const check: Record<OnboardingField, () => string | null> = {
    displayName: () => validateDisplayName(a.displayName),
    birthDate: () => validateBirthDate(a.birthDate, now),
    educationLevel: () => validateEducationLevel(a.educationLevel),
    parentEmail: () => validateParentEmail(a.parentEmail, ownEmail),
    interests: () => validateInterests(a.interests),
  }
  return pickErrors((Object.keys(errors) as OnboardingField[]).map((f) => [f, check[f]()]))
}

// Perpindahan langkah

export interface StepResult {
  state: OnboardingState
  errors: OnboardingErrors
}

/** Tombol "Lanjut". Di langkah 4 tidak berpindah (simpan ditangani terpisah). */
export function goNext(s: OnboardingState, ownEmail: string | null | undefined, now: Date | number): StepResult {
  const a = s.answers
  const stay = (errors: OnboardingErrors): StepResult => ({ state: s, errors })
  const to = (step: OnboardingStep, sub: OnboardingSub = null): StepResult => ({
    state: { ...s, step, sub },
    errors: {},
  })

  switch (s.step) {
    case 1:
      return to(2)
    case 2: {
      if (s.sub === 'rejected') return stay({})
      if (s.sub === 'parent') {
        const message = validateParentEmail(a.parentEmail, ownEmail)
        return message ? stay({ parentEmail: message }) : to(3)
      }
      const errors = profileStepErrors(a, now)
      if (Object.keys(errors).length > 0) return stay(errors)
      const mode = modeFromBirthDate(a.birthDate, now)
      if (mode === 'rejected') return to(2, 'rejected')
      if (mode === 'student') return to(2, 'parent')
      return to(3)
    }
    case 3: {
      const message = validateInterests(a.interests)
      return message ? stay({ interests: message }) : to(4)
    }
    default:
      return stay({})
  }
}

/** Tombol kembali. Dari layar penolakan ("Ubah") kembali ke isian data diri. */
export function goBack(s: OnboardingState, now: Date | number): OnboardingState {
  switch (s.step) {
    case 2:
      return s.sub ? { ...s, sub: null } : { ...s, step: 1 }
    case 3:
      return modeFromBirthDate(s.answers.birthDate, now) === 'student'
        ? { ...s, step: 2, sub: 'parent' }
        : { ...s, step: 2, sub: null }
    case 4:
      return { ...s, step: 3, sub: null }
    default:
      return s
  }
}

/** Langkah terjauh yang boleh dibuka dengan jawaban ini (tidak bisa melompati langkah). */
export function maxReachableStep(
  a: OnboardingAnswers,
  ownEmail: string | null | undefined,
  now: Date | number,
): OnboardingStep {
  if (Object.keys(profileStepErrors(a, now)).length > 0) return 2
  const mode = modeFromBirthDate(a.birthDate, now)
  if (mode === 'rejected') return 2
  if (mode === 'student' && validateParentEmail(a.parentEmail, ownEmail)) return 2
  if (validateInterests(a.interests)) return 3
  return 4
}

/** Rapikan state (mis. dari sessionStorage) supaya tidak melompati langkah. */
export function sanitizeState(
  s: OnboardingState,
  ownEmail: string | null | undefined,
  now: Date | number,
): OnboardingState {
  const known = new Set<string>(INTEREST_TAGS)
  const interests = s.answers.interests.filter((t, i, all) => known.has(t) && all.indexOf(t) === i)
  const answers = { ...s.answers, interests: interests.slice(0, MAX_INTERESTS) }
  const step = Math.min(s.step, maxReachableStep(answers, ownEmail, now)) as OnboardingStep

  let sub: OnboardingSub = null
  if (step === 2 && s.sub) {
    const mode = modeFromBirthDate(answers.birthDate, now)
    const profileOk = Object.keys(profileStepErrors(answers, now)).length === 0
    if (profileOk && s.sub === 'rejected' && mode === 'rejected') sub = 'rejected'
    if (profileOk && s.sub === 'parent' && mode === 'student') sub = 'parent'
  }
  return { step, sub, answers }
}

/** Ubah data mentah dari sessionStorage menjadi state, atau null bila bentuknya tidak cocok. */
export function parseSavedState(raw: unknown): OnboardingState | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const a = r.answers as Record<string, unknown> | undefined
  if (![1, 2, 3, 4].includes(r.step as number) || !a || typeof a !== 'object') return null
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  const c = (a.consents ?? {}) as Record<string, unknown>
  const levels: string[] = ['sma_smk', 'university', 'general']
  const initial = initialOnboardingState()
  return {
    step: r.step as OnboardingStep,
    sub: r.sub === 'parent' || r.sub === 'rejected' ? r.sub : null,
    answers: {
      consents: {
        interests: c.interests === true,
        activity: c.activity === true,
        aiProcessing: c.aiProcessing === true,
        notifications: c.notifications === true,
      },
      displayName: str(a.displayName).slice(0, DISPLAY_NAME_MAX),
      birthDate: /^\d{4}-\d{2}-\d{2}$/.test(str(a.birthDate)) ? str(a.birthDate) : '',
      educationLevel: levels.includes(str(a.educationLevel))
        ? (a.educationLevel as EducationLevel)
        : initial.answers.educationLevel,
      institution: str(a.institution),
      parentEmail: str(a.parentEmail),
      interests: Array.isArray(a.interests) ? a.interests.filter((t) => typeof t === 'string') : [],
    },
  }
}

// Simpan

/**
 * Susun data profil dari jawaban. Dipanggil hanya setelah semua langkah valid.
 * @throws Error bila tanggal lahir tidak valid atau usia di bawah 16.
 */
export function buildNewProfile(
  a: OnboardingAnswers,
  user: { emailVerified: boolean },
  now: Date | number,
): NewUserProfile {
  const mode = modeFromBirthDate(a.birthDate, now)
  if (mode === null || mode === 'rejected') throw new Error('Usia tidak memenuhi syarat')
  if (!a.educationLevel) throw new Error('Jenjang belum dipilih')
  const student = mode === 'student'

  return {
    displayName: a.displayName.trim(),
    birthDate: a.birthDate,
    educationLevel: a.educationLevel,
    institution: a.institution.trim() || undefined,
    interests: a.interests.slice(0, MAX_INTERESTS),
    accountMode: mode,
    emailVerified: user.emailVerified,
    onboardingCompleted: true,
    // "Data akun" wajib: syarat layanan dan kebijakan privasi.
    consents: { terms: true, privacy: true, ...a.consents },
    parentEmail: student ? a.parentEmail.trim() : undefined,
    // TODO(batch-1/B): kirim email permintaan persetujuan ke orang tua/wali lewat
    // Vercel Function; server yang mengubah status ini jadi 'approved'/'rejected'.
    parentConsentStatus: student ? 'pending' : undefined,
    // Pelajar tetap discoverable: pencarian orang sudah dibatasi sesama pelajar
    // oleh canSeeInPeopleSearch (lib/accountRules.ts).
    privacy: { discoverable: true, visibleStats: ['totalSessions', 'weeklyStreak'] },
    googleConnected: false,
  }
}

/** Pesan untuk error saat menyimpan profil (Firestore). */
export function saveErrorMessage(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : ''
  if (code === 'permission-denied') {
    return 'Profilmu belum bisa disimpan karena ditolak server. Coba lagi, atau hubungi kami kalau terus terjadi.'
  }
  if (code === 'mock') return 'Mode dummy: profil tidak disimpan ke Firestore.'
  if (code === 'unavailable' || code === 'deadline-exceeded') {
    return 'Koneksi internet bermasalah. Cek jaringanmu, lalu coba lagi.'
  }
  return 'Profilmu belum tersimpan. Coba lagi sebentar lagi ya.'
}
