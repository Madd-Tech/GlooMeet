import { describe, expect, it } from 'vitest'
import {
  deriveAuthStatus,
  readRedirectFrom,
  resolveGuard,
  type AuthStatus,
  type GuardInput,
} from './authLogic'

const user = { uid: 'u1' }

describe('deriveAuthStatus', () => {
  it('loading sampai Firebase Auth menjawab', () => {
    expect(deriveAuthStatus({ user: undefined, emailVerified: false, profile: undefined })).toBe(
      'loading',
    )
  })

  it('signedOut bila tidak ada user', () => {
    expect(deriveAuthStatus({ user: null, emailVerified: false, profile: undefined })).toBe(
      'signedOut',
    )
  })

  it('unverified tanpa menunggu profil', () => {
    expect(deriveAuthStatus({ user, emailVerified: false, profile: undefined })).toBe('unverified')
    expect(
      deriveAuthStatus({ user, emailVerified: false, profile: { onboardingCompleted: true } }),
    ).toBe('unverified')
  })

  it('loading selama profil belum terbaca', () => {
    expect(deriveAuthStatus({ user, emailVerified: true, profile: undefined })).toBe('loading')
  })

  it('needsOnboarding bila profil belum ada atau onboarding belum selesai', () => {
    expect(deriveAuthStatus({ user, emailVerified: true, profile: null })).toBe('needsOnboarding')
    expect(
      deriveAuthStatus({ user, emailVerified: true, profile: { onboardingCompleted: false } }),
    ).toBe('needsOnboarding')
  })

  it('ready bila semua lengkap', () => {
    expect(
      deriveAuthStatus({ user, emailVerified: true, profile: { onboardingCompleted: true } }),
    ).toBe('ready')
  })
})

describe('readRedirectFrom', () => {
  it('menerima path internal', () => {
    expect(readRedirectFrom({ from: '/grup/abc?tab=sesi#x' })).toBe('/grup/abc?tab=sesi#x')
  })

  it('menolak state kosong, URL luar, dan layar auth', () => {
    expect(readRedirectFrom(null)).toBeNull()
    expect(readRedirectFrom({})).toBeNull()
    expect(readRedirectFrom({ from: 42 })).toBeNull()
    expect(readRedirectFrom({ from: 'https://contoh.test' })).toBeNull()
    expect(readRedirectFrom({ from: '//contoh.test/x' })).toBeNull()
    expect(readRedirectFrom({ from: '/masuk' })).toBeNull()
    expect(readRedirectFrom({ from: '/onboarding?x=1' })).toBeNull()
  })
})

const base = (over: Partial<GuardInput>): GuardInput => ({
  kind: 'app',
  status: 'ready',
  limitedAllowed: false,
  currentPath: '/pesan',
  locationState: null,
  ...over,
})

describe('resolveGuard', () => {
  it('loading di semua jenis guard', () => {
    for (const kind of ['guest', 'verifyEmail', 'onboarding', 'app'] as const) {
      expect(resolveGuard(base({ kind, status: 'loading' }))).toEqual({ type: 'loading' })
    }
  })

  describe('halaman app', () => {
    it('ready → boleh', () => {
      expect(resolveGuard(base({}))).toEqual({ type: 'allow' })
    })

    it('signedOut → Masuk dengan tujuan asal', () => {
      expect(
        resolveGuard(base({ status: 'signedOut', currentPath: '/grup/abc?tab=sesi' })),
      ).toEqual({ type: 'redirect', to: '/masuk', state: { from: '/grup/abc?tab=sesi' } })
    })

    it('unverified → Cek Email, kecuali route mode terbatas', () => {
      expect(resolveGuard(base({ status: 'unverified' }))).toEqual({
        type: 'redirect',
        to: '/cek-email',
        state: { from: '/pesan' },
      })
      expect(resolveGuard(base({ status: 'unverified', limitedAllowed: true }))).toEqual({
        type: 'allow',
      })
    })

    it('signedOut tetap ke Masuk walau route mode terbatas', () => {
      expect(resolveGuard(base({ status: 'signedOut', limitedAllowed: true })).type).toBe(
        'redirect',
      )
    })

    it('needsOnboarding → Onboarding, juga di route mode terbatas', () => {
      expect(resolveGuard(base({ status: 'needsOnboarding', limitedAllowed: true }))).toEqual({
        type: 'redirect',
        to: '/onboarding',
        state: { from: '/pesan' },
      })
    })
  })

  describe('Masuk/Daftar (guest)', () => {
    const guest = (status: AuthStatus, locationState: unknown = null) =>
      resolveGuard(base({ kind: 'guest', status, currentPath: '/masuk', locationState }))

    it('signedOut → boleh', () => {
      expect(guest('signedOut')).toEqual({ type: 'allow' })
    })

    it('ready → tujuan asal, atau Beranda', () => {
      expect(guest('ready', { from: '/grup/abc' })).toEqual({ type: 'redirect', to: '/grup/abc' })
      expect(guest('ready')).toEqual({ type: 'redirect', to: '/jadwal' })
      expect(guest('ready', { from: '/daftar' })).toEqual({ type: 'redirect', to: '/jadwal' })
    })

    it('setelah login tapi belum verifikasi/onboarding, tujuan asal ikut dibawa', () => {
      expect(guest('unverified', { from: '/grup/abc' })).toEqual({
        type: 'redirect',
        to: '/cek-email',
        state: { from: '/grup/abc' },
      })
      expect(guest('needsOnboarding')).toEqual({ type: 'redirect', to: '/onboarding' })
    })
  })

  describe('Cek Email', () => {
    const cek = (status: AuthStatus, locationState: unknown = null) =>
      resolveGuard(base({ kind: 'verifyEmail', status, currentPath: '/cek-email', locationState }))

    it('hanya untuk unverified', () => {
      expect(cek('unverified')).toEqual({ type: 'allow' })
      expect(cek('signedOut')).toEqual({ type: 'redirect', to: '/masuk' })
    })

    it('setelah verifikasi lanjut ke Onboarding atau tujuan asal', () => {
      expect(cek('needsOnboarding', { from: '/pesan' })).toEqual({
        type: 'redirect',
        to: '/onboarding',
        state: { from: '/pesan' },
      })
      expect(cek('ready', { from: '/pesan' })).toEqual({ type: 'redirect', to: '/pesan' })
    })
  })

  describe('Onboarding', () => {
    const onb = (status: AuthStatus, locationState: unknown = null) =>
      resolveGuard(base({ kind: 'onboarding', status, currentPath: '/onboarding', locationState }))

    it('hanya untuk needsOnboarding', () => {
      expect(onb('needsOnboarding')).toEqual({ type: 'allow' })
      expect(onb('unverified')).toEqual({ type: 'redirect', to: '/cek-email' })
      expect(onb('signedOut')).toEqual({ type: 'redirect', to: '/masuk' })
    })

    it('ready → tujuan asal, atau Beranda', () => {
      expect(onb('ready')).toEqual({ type: 'redirect', to: '/jadwal' })
      expect(onb('ready', { from: '/belajar' })).toEqual({ type: 'redirect', to: '/belajar' })
    })
  })
})
