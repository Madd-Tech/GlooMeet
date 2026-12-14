import { describe, expect, it } from 'vitest'
import { accountModeFromAge, ageFromBirthDate } from '../../lib/accountRules'
import { getMockUser, mockStatus } from './mockUsers'

describe('getMockUser', () => {
  it.each(['adult', 'student'] as const)('user contoh %s konsisten dengan aturan usia', (key) => {
    const { profile, firebaseUser } = getMockUser(key)
    expect(profile.accountMode).toBe(key)
    expect(accountModeFromAge(ageFromBirthDate(profile.birthDate))).toBe(key)
    expect(profile.onboardingCompleted).toBe(true)
    expect(firebaseUser.uid).toBe(profile.uid)
    expect(firebaseUser.emailVerified).toBe(true)
  })

  it('akun pelajar punya email orang tua yang sudah menyetujui', () => {
    const { profile } = getMockUser('student')
    expect(profile.parentEmail).toBeTruthy()
    expect(profile.parentConsentStatus).toBe('approved')
  })

  it('default ke akun dewasa', () => {
    expect(getMockUser(undefined).key).toBe('adult')
    expect(getMockUser('lainnya').key).toBe('adult')
  })

  it('VITE_MOCK_STATUS: nilai yang dikenal dipakai, selain itu ready', () => {
    expect(mockStatus('needsOnboarding')).toBe('needsOnboarding')
    expect(mockStatus('unverified')).toBe('unverified')
    expect(mockStatus('signedOut')).toBe('signedOut')
    expect(mockStatus('')).toBe('ready')
    expect(mockStatus('lainnya')).toBe('ready')
  })
})
