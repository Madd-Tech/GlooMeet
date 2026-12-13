import { describe, expect, it } from 'vitest'
import { authErrorCode, authErrorField, authErrorMessage } from './authErrors'
import { cooldownRemaining } from './cooldown'
import {
  firstErrorField,
  revalidateShown,
  validateAll,
  validateOne,
  type Validators,
} from './formValidation'
import { maskEmail } from './maskEmail'
import {
  validateEmail,
  validateNewPassword,
  validatePasswordConfirm,
  validatePasswordFilled,
  validateTermsAccepted,
} from './validation'

const fbError = (code: string) => Object.assign(new Error(code), { code })

describe('authErrors', () => {
  it('menerjemahkan kode yang diminta', () => {
    expect(authErrorMessage(fbError('auth/email-already-in-use'))).toMatch(/sudah dipakai/)
    expect(authErrorMessage(fbError('auth/invalid-email'))).toMatch(/Format email/)
    expect(authErrorMessage(fbError('auth/weak-password'))).toMatch(/terlalu lemah/)
    expect(authErrorMessage(fbError('auth/network-request-failed'))).toMatch(/Koneksi internet/)
    expect(authErrorMessage(fbError('auth/too-many-requests'))).toMatch(/Terlalu banyak/)
  })

  it('password salah dan user tidak ditemukan memakai pesan yang sama', () => {
    const codes = [
      'auth/wrong-password',
      'auth/user-not-found',
      'auth/invalid-credential',
      'auth/invalid-login-credentials',
    ]
    const messages = new Set(codes.map((c) => authErrorMessage(fbError(c))))
    expect([...messages]).toEqual(['Email atau password salah.'])
    for (const c of codes) expect(authErrorField(fbError(c))).toBeNull()
  })

  it('pesan umum untuk kode tidak dikenal dan error non-Firebase', () => {
    const fallback = authErrorMessage(fbError('auth/sesuatu-baru'))
    expect(fallback).toMatch(/Coba lagi/)
    expect(authErrorMessage(new Error('x'))).toBe(fallback)
    expect(authErrorMessage(null)).toBe(fallback)
    expect(authErrorCode('auth/invalid-email')).toBeNull()
  })

  it('menunjuk field yang terkait', () => {
    expect(authErrorField(fbError('auth/email-already-in-use'))).toBe('email')
    expect(authErrorField(fbError('auth/invalid-email'))).toBe('email')
    expect(authErrorField(fbError('auth/weak-password'))).toBe('password')
    expect(authErrorField(fbError('auth/network-request-failed'))).toBeNull()
  })
})

describe('validation', () => {
  it('email', () => {
    expect(validateEmail('')).toMatch(/Isi email/)
    expect(validateEmail('   ')).toMatch(/Isi email/)
    expect(validateEmail('andi')).toMatch(/Format email/)
    expect(validateEmail('andi@gmail')).toMatch(/Format email/)
    expect(validateEmail('andi @gmail.com')).toMatch(/Format email/)
    expect(validateEmail(' andi@gmail.com ')).toBeNull()
  })

  it('password baru: minimal 8, huruf dan angka', () => {
    expect(validateNewPassword('')).toMatch(/Isi password/)
    expect(validateNewPassword('abc1234')).toMatch(/minimal 8/)
    expect(validateNewPassword('abcdefgh')).toMatch(/huruf dan angka/)
    expect(validateNewPassword('12345678')).toMatch(/huruf dan angka/)
    expect(validateNewPassword('abcd1234')).toBeNull()
    expect(validateNewPassword('Belajar 2026!')).toBeNull()
  })

  it('password masuk hanya wajib diisi', () => {
    expect(validatePasswordFilled('')).toMatch(/Isi password/)
    expect(validatePasswordFilled('a')).toBeNull()
  })

  it('konfirmasi password', () => {
    expect(validatePasswordConfirm('', 'abcd1234')).toMatch(/Ulangi/)
    expect(validatePasswordConfirm('abcd123', 'abcd1234')).toMatch(/belum sama/)
    expect(validatePasswordConfirm('abcd1234', 'abcd1234')).toBeNull()
  })

  it('persetujuan wajib', () => {
    expect(validateTermsAccepted(false)).toMatch(/Centang/)
    expect(validateTermsAccepted(true)).toBeNull()
  })
})

describe('maskEmail', () => {
  it('huruf pertama + *** + domain', () => {
    expect(maskEmail('andi@gmail.com')).toBe('a***@gmail.com')
    expect(maskEmail('a@gmail.com')).toBe('a***@gmail.com')
    expect(maskEmail(' Nabila.Putri@sekolah.sch.id ')).toBe('N***@sekolah.sch.id')
  })

  it('aman untuk nilai kosong atau tanpa @', () => {
    expect(maskEmail(null)).toBe('')
    expect(maskEmail('')).toBe('')
    expect(maskEmail('andi')).toBe('a***')
    expect(maskEmail('@gmail.com')).toBe('@***')
  })
})

describe('cooldownRemaining', () => {
  const t0 = 1_800_000_000_000

  it('0 bila belum pernah kirim', () => {
    expect(cooldownRemaining(null, t0)).toBe(0)
  })

  it('menghitung mundur 60 detik, dibulatkan ke atas', () => {
    expect(cooldownRemaining(t0, t0)).toBe(60)
    expect(cooldownRemaining(t0, t0 + 1)).toBe(60)
    expect(cooldownRemaining(t0, t0 + 59_001)).toBe(1)
    expect(cooldownRemaining(t0, t0 + 60_000)).toBe(0)
    expect(cooldownRemaining(t0, t0 + 3_600_000)).toBe(0)
  })

  it('jam perangkat mundur tidak membuat jeda lebih dari batas', () => {
    expect(cooldownRemaining(t0, t0 - 30_000)).toBe(60)
  })
})

describe('formValidation', () => {
  type V = { email: string; password: string; confirm: string }
  const validators: Validators<V> = {
    email: validateEmail,
    password: validateNewPassword,
    confirm: (v, all) => validatePasswordConfirm(v, all.password),
  }
  const empty: V = { email: '', password: '', confirm: '' }

  it('submit memvalidasi semua field dan menunjuk field pertama', () => {
    const errors = validateAll(validators, { ...empty, email: 'andi@gmail.com' })
    expect(Object.keys(errors)).toEqual(['password', 'confirm'])
    expect(firstErrorField(validators, errors)).toBe('password')
  })

  it('blur hanya memvalidasi field itu', () => {
    const errors = validateOne(validators, {}, 'email', { ...empty, email: 'andi' })
    expect(Object.keys(errors)).toEqual(['email'])
  })

  it('mengetik tidak memunculkan error baru, tapi menghapus error yang sudah benar', () => {
    expect(revalidateShown(validators, {}, { ...empty, email: 'andi' })).toEqual({})
    const shown = { email: 'Format email belum benar, contoh: nama@gmail.com' }
    expect(revalidateShown(validators, shown, { ...empty, email: 'andi@gmail.com' })).toEqual({})
  })

  it('error konfirmasi ikut diperbarui saat password diubah', () => {
    const shown = { confirm: 'Password belum sama.' }
    const values = { email: '', password: 'abcd1234', confirm: 'abcd1234' }
    expect(revalidateShown(validators, shown, values)).toEqual({})
  })

  it('objek error sama bila tidak ada perubahan', () => {
    const shown = { email: 'Isi email dulu.' }
    expect(revalidateShown(validators, shown, empty)).toBe(shown)
  })
})
