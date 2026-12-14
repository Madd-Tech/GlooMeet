import { describe, expect, it } from 'vitest'
import { newProfileProblems } from '../auth/newProfileRules'
import { filterInterestTags } from './interestTags'
import {
  buildNewProfile,
  goBack,
  goNext,
  initialOnboardingState,
  maxReachableStep,
  parseSavedState,
  revalidateShownErrors,
  sanitizeState,
  saveErrorMessage,
  validateBirthDate,
  validateParentEmail,
  type OnboardingAnswers,
  type OnboardingState,
} from './onboardingState'

const now = new Date('2026-12-14T10:00:00+07:00')
const own = 'nabila@example.com'

function withAnswers(patch: Partial<OnboardingAnswers>, step: OnboardingState['step'] = 2): OnboardingState {
  const s = initialOnboardingState()
  return { ...s, step, answers: { ...s.answers, ...patch } }
}

const base = { displayName: 'Nabila', educationLevel: 'sma_smk' as const }
const age15 = '2011-06-01'
const age17 = '2009-06-01'
const age20 = '2006-06-01'

describe('validasi', () => {
  it('tanggal lahir', () => {
    expect(validateBirthDate('', now)).toMatch(/Isi tanggal/)
    expect(validateBirthDate('2026-12-15', now)).toMatch(/masa depan/)
    expect(validateBirthDate('2010-02-30', now)).toMatch(/belum benar/)
    expect(validateBirthDate('1900-01-01', now)).toMatch(/tahun lahir/)
    expect(validateBirthDate(age20, now)).toBeNull()
  })

  it('email orang tua harus valid dan berbeda dari email sendiri', () => {
    expect(validateParentEmail('', own)).toMatch(/Isi email orang tua/)
    expect(validateParentEmail('ortu', own)).toMatch(/Format email/)
    expect(validateParentEmail(' NABILA@example.com ', own)).toMatch(/berbeda/)
    expect(validateParentEmail('ibu@example.com', own)).toBeNull()
  })

  it('error yang tampil hilang begitu jawabannya benar', () => {
    const a = { ...initialOnboardingState().answers, displayName: 'Nabila' }
    expect(revalidateShownErrors({ displayName: 'x', birthDate: 'y' }, a, own, now)).toEqual({
      birthDate: 'Isi tanggal lahirmu.',
    })
  })
})

describe('goNext', () => {
  it('langkah 1 ke 2 tanpa syarat', () => {
    expect(goNext(initialOnboardingState(), own, now).state.step).toBe(2)
  })

  it('langkah 2 menahan bila data diri belum lengkap', () => {
    const r = goNext(withAnswers({}), own, now)
    expect(r.state.step).toBe(2)
    expect(Object.keys(r.errors).sort()).toEqual(['birthDate', 'displayName', 'educationLevel'])
  })

  it('usia 15 → layar penolakan', () => {
    const r = goNext(withAnswers({ ...base, birthDate: age15 }), own, now)
    expect(r.state).toMatchObject({ step: 2, sub: 'rejected' })
  })

  it('usia 17 → sub-langkah orang tua, lalu langkah 3 setelah email valid', () => {
    const r = goNext(withAnswers({ ...base, birthDate: age17 }), own, now)
    expect(r.state).toMatchObject({ step: 2, sub: 'parent' })
    const blocked = goNext({ ...r.state, answers: { ...r.state.answers, parentEmail: own } }, own, now)
    expect(blocked.errors.parentEmail).toMatch(/berbeda/)
    const ok = goNext(
      { ...r.state, answers: { ...r.state.answers, parentEmail: 'ibu@example.com' } },
      own,
      now,
    )
    expect(ok.state).toMatchObject({ step: 3, sub: null })
  })

  it('usia 20 → langsung langkah 3', () => {
    const r = goNext(withAnswers({ ...base, birthDate: age20 }), own, now)
    expect(r.state).toMatchObject({ step: 3, sub: null })
  })

  it('langkah 3 butuh minimal 1 minat', () => {
    const s = withAnswers({ ...base, birthDate: age20 }, 3)
    expect(goNext(s, own, now).errors.interests).toMatch(/minimal 1/)
    const ok = goNext({ ...s, answers: { ...s.answers, interests: ['Fisika'] } }, own, now)
    expect(ok.state.step).toBe(4)
  })
})

describe('goBack', () => {
  it('dari penolakan ("Ubah") kembali ke isian data diri', () => {
    const s = { ...withAnswers({ ...base, birthDate: age15 }), sub: 'rejected' as const }
    expect(goBack(s, now)).toMatchObject({ step: 2, sub: null })
  })

  it('pelajar dari langkah 3 kembali ke sub-langkah orang tua', () => {
    expect(goBack(withAnswers({ ...base, birthDate: age17 }, 3), now)).toMatchObject({
      step: 2,
      sub: 'parent',
    })
    expect(goBack(withAnswers({ ...base, birthDate: age20 }, 3), now)).toMatchObject({
      step: 2,
      sub: null,
    })
  })

  it('langkah 1 tidak bergerak', () => {
    expect(goBack(initialOnboardingState(), now).step).toBe(1)
  })
})

describe('pemulihan dari sessionStorage', () => {
  it('tidak bisa melompati langkah', () => {
    expect(maxReachableStep(initialOnboardingState().answers, own, now)).toBe(2)
    const s = sanitizeState(withAnswers({ ...base, birthDate: age20 }, 4), own, now)
    expect(s.step).toBe(3)
    const student = sanitizeState(
      withAnswers({ ...base, birthDate: age17, interests: ['Fisika'] }, 4),
      own,
      now,
    )
    expect(student).toMatchObject({ step: 2, sub: null })
  })

  it('jawaban lengkap memulihkan langkah 4', () => {
    const s = withAnswers(
      { ...base, birthDate: age17, parentEmail: 'ibu@example.com', interests: ['Fisika'] },
      4,
    )
    expect(sanitizeState(s, own, now).step).toBe(4)
  })

  it('layar penolakan dipulihkan hanya bila usianya memang di bawah 16', () => {
    const rejected = { ...withAnswers({ ...base, birthDate: age15 }), sub: 'rejected' as const }
    expect(sanitizeState(rejected, own, now).sub).toBe('rejected')
    const fake = { ...withAnswers({ ...base, birthDate: age20 }), sub: 'rejected' as const }
    expect(sanitizeState(fake, own, now).sub).toBeNull()
  })

  it('tag tidak dikenal dan duplikat dibuang, maksimal 5', () => {
    const s = withAnswers(
      { interests: ['Fisika', 'Fisika', 'Hacking', 'Kimia', 'Biologi', 'Python', 'Excel', 'Pajak'] },
      1,
    )
    expect(sanitizeState(s, own, now).answers.interests).toEqual([
      'Fisika',
      'Kimia',
      'Biologi',
      'Python',
      'Excel',
    ])
  })

  it('parseSavedState menolak bentuk yang salah dan merapikan nilainya', () => {
    expect(parseSavedState(null)).toBeNull()
    expect(parseSavedState({ step: 9, answers: {} })).toBeNull()
    const parsed = parseSavedState({
      step: 2,
      sub: 'aneh',
      answers: { consents: { activity: true, terms: false }, birthDate: '12/01/2009', educationLevel: 'sd', interests: ['Fisika', 3] },
    })
    expect(parsed).toMatchObject({
      step: 2,
      sub: null,
      answers: {
        consents: { activity: true, interests: false },
        birthDate: '',
        educationLevel: '',
        interests: ['Fisika'],
      },
    })
  })
})

describe('buildNewProfile', () => {
  const answers = (birthDate: string): OnboardingAnswers => ({
    ...initialOnboardingState().answers,
    ...base,
    birthDate,
    institution: '  ',
    parentEmail: ' ibu@example.com ',
    interests: ['Fisika'],
    consents: { interests: true, activity: false, aiProcessing: false, notifications: true },
  })

  it('akun pelajar: email orang tua dan status pending, lolos pemeriksaan', () => {
    const p = buildNewProfile(answers(age17), { emailVerified: true }, now)
    expect(p).toMatchObject({
      accountMode: 'student',
      parentEmail: 'ibu@example.com',
      parentConsentStatus: 'pending',
      onboardingCompleted: true,
      googleConnected: false,
      institution: undefined,
      consents: { terms: true, privacy: true, interests: true, notifications: true },
    })
    expect(newProfileProblems(p, own, now)).toEqual([])
  })

  it('akun dewasa: tanpa data orang tua walau sempat diisi', () => {
    const p = buildNewProfile(answers(age20), { emailVerified: true }, now)
    expect(p.accountMode).toBe('adult')
    expect(p.parentEmail).toBeUndefined()
    expect(p.parentConsentStatus).toBeUndefined()
    expect(newProfileProblems(p, own, now)).toEqual([])
  })

  it('usia 15 tidak pernah menghasilkan profil', () => {
    expect(() => buildNewProfile(answers(age15), { emailVerified: true }, now)).toThrow()
  })
})

describe('lainnya', () => {
  it('cari tag tanpa membedakan huruf', () => {
    expect(filterInterestTags('utbk')).toEqual(['UTBK Saintek', 'UTBK Soshum'])
    expect(filterInterestTags('').length).toBe(24)
    expect(filterInterestTags('zzz')).toEqual([])
  })

  it('pesan error simpan', () => {
    expect(saveErrorMessage({ code: 'permission-denied' })).toMatch(/ditolak server/)
    expect(saveErrorMessage({ code: 'unavailable' })).toMatch(/Koneksi/)
    expect(saveErrorMessage(new Error('x'))).toMatch(/belum tersimpan/)
  })
})
