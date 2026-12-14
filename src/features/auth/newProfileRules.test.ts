import { describe, expect, it } from 'vitest'
import { newProfileProblems, type NewUserProfile } from './newProfileRules'

const now = new Date('2026-12-14T10:00:00+07:00')

const adult: NewUserProfile = {
  displayName: 'Rizky Pratama',
  birthDate: '2006-05-01',
  educationLevel: 'university',
  interests: ['Basis Data'],
  accountMode: 'adult',
  emailVerified: true,
  onboardingCompleted: true,
  consents: { terms: true, privacy: true },
  privacy: { discoverable: true, visibleStats: [] },
  googleConnected: false,
}

const student: NewUserProfile = {
  ...adult,
  birthDate: '2009-06-01',
  educationLevel: 'sma_smk',
  accountMode: 'student',
  parentEmail: 'ortu@example.com',
  parentConsentStatus: 'pending',
}

describe('newProfileProblems', () => {
  it('profil dewasa dan pelajar yang benar lolos', () => {
    expect(newProfileProblems(adult, 'rizky@example.com', now)).toEqual([])
    expect(newProfileProblems(student, 'nabila@example.com', now)).toEqual([])
  })

  it('menolak usia di bawah 16', () => {
    const p = newProfileProblems({ ...student, birthDate: '2011-01-01' }, null, now)
    expect(p).toContain('usia di bawah 16 tahun')
  })

  it('menolak accountMode yang tidak cocok dengan usia', () => {
    expect(newProfileProblems({ ...adult, birthDate: '2009-06-01' }, null, now)).toContain(
      'accountMode tidak cocok dengan usia',
    )
  })

  it('pas di hari ulang tahun ke-18 sudah dewasa', () => {
    expect(newProfileProblems({ ...adult, birthDate: '2008-12-14' }, null, now)).toEqual([])
    expect(newProfileProblems({ ...adult, birthDate: '2008-12-15' }, null, now)).toContain(
      'accountMode tidak cocok dengan usia',
    )
  })

  it('akun pelajar wajib email orang tua yang berbeda dan status pending', () => {
    expect(newProfileProblems({ ...student, parentEmail: undefined }, null, now)).toContain(
      'parentEmail wajib untuk akun pelajar',
    )
    expect(
      newProfileProblems({ ...student, parentEmail: ' Nabila@Example.com ' }, 'nabila@example.com', now),
    ).toContain('parentEmail sama dengan email akun')
    expect(
      newProfileProblems({ ...student, parentConsentStatus: undefined }, null, now),
    ).toContain("parentConsentStatus harus 'pending'")
  })

  it('akun dewasa tidak membawa data orang tua', () => {
    expect(newProfileProblems({ ...adult, parentEmail: 'x@example.com' }, null, now)).toContain(
      'akun dewasa tidak membawa data orang tua',
    )
  })

  it('persetujuan wajib dan batas minat', () => {
    const p = newProfileProblems(
      { ...adult, consents: { terms: true }, interests: ['a', 'b', 'c', 'd', 'e', 'f'] },
      null,
      now,
    )
    expect(p).toContain('persetujuan privacy wajib')
    expect(p).toContain('minat maksimal 5')
  })

  it('tanggal lahir rusak', () => {
    expect(newProfileProblems({ ...adult, birthDate: '2006-02-30' }, null, now)).toContain(
      'birthDate tidak valid',
    )
  })
})
