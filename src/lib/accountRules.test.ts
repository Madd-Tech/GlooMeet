import { describe, expect, it } from 'vitest'
import type { AccountMode, PrivacySettings } from '../types'
import {
  accountModeFromAge,
  ageFromBirthDate,
  canDirectMessage,
  canOneOnOneSession,
  canSeeInPeopleSearch,
  canSeeMeetupProposal,
  isAdult,
  isStudent,
} from './accountRules'

/** Instan pada jam dinding WIB (UTC+7), mis. wib('2026-03-10T00:00'). */
const wib = (local: string) => new Date(`${local}:00+07:00`)

const privacy = (discoverable: boolean): PrivacySettings => ({ discoverable, visibleStats: [] })
const person = (uid: string, accountMode: AccountMode, discoverable = true) => ({
  uid,
  accountMode,
  privacy: privacy(discoverable),
})

const adult = person('a1', 'adult')
const adult2 = person('a2', 'adult')
const student = person('s1', 'student')
const student2 = person('s2', 'student')
/** Profil yang accountMode-nya belum ditulis server. */
const unknown = { uid: 'u1', privacy: privacy(true) } as unknown as typeof adult

describe('isStudent / isAdult', () => {
  it('membaca accountMode', () => {
    expect(isStudent(student)).toBe(true)
    expect(isAdult(student)).toBe(false)
    expect(isAdult(adult)).toBe(true)
    expect(isStudent(adult)).toBe(false)
  })

  it('false untuk profil kosong atau mode belum ada', () => {
    expect(isStudent(null)).toBe(false)
    expect(isAdult(undefined)).toBe(false)
    expect(isStudent(unknown)).toBe(false)
    expect(isAdult(unknown)).toBe(false)
  })
})

describe('ageFromBirthDate', () => {
  const birth = '2010-03-10'

  it('ulang tahun ke-16: belum 16 sehari sebelumnya, tepat 16 pukul 00.00 WIB', () => {
    expect(ageFromBirthDate(birth, wib('2026-03-09T23:59'))).toBe(15)
    expect(ageFromBirthDate(birth, wib('2026-03-10T00:00'))).toBe(16)
  })

  it('ulang tahun ke-18: belum 18 sehari sebelumnya, tepat 18 pukul 00.00 WIB', () => {
    expect(ageFromBirthDate(birth, wib('2028-03-09T23:59'))).toBe(17)
    expect(ageFromBirthDate(birth, wib('2028-03-10T00:00'))).toBe(18)
  })

  it('memakai tanggal WIB, bukan UTC', () => {
    // 2026-03-09 17:00 UTC = 2026-03-10 00:00 WIB → sudah berulang tahun di Jakarta.
    expect(ageFromBirthDate(birth, new Date('2026-03-09T17:00:00Z'))).toBe(16)
    // 2026-03-09 16:59 UTC = 2026-03-09 23:59 WIB → belum.
    expect(ageFromBirthDate(birth, new Date('2026-03-09T16:59:00Z'))).toBe(15)
  })

  it('menerima timestamp angka', () => {
    expect(ageFromBirthDate(birth, wib('2028-03-10T08:00').getTime())).toBe(18)
  })

  it('lahir 29 Februari: bertambah pada 1 Maret di tahun bukan kabisat', () => {
    expect(ageFromBirthDate('2008-02-29', wib('2025-02-28T12:00'))).toBe(16)
    expect(ageFromBirthDate('2008-02-29', wib('2026-02-28T12:00'))).toBe(17)
    expect(ageFromBirthDate('2008-02-29', wib('2026-03-01T00:00'))).toBe(18)
    expect(ageFromBirthDate('2008-02-29', wib('2028-02-29T00:00'))).toBe(20)
  })

  it('lahir hari ini = 0 tahun', () => {
    expect(ageFromBirthDate('2026-12-13', wib('2026-12-13T00:00'))).toBe(0)
  })

  it('menolak format atau tanggal tidak valid', () => {
    expect(() => ageFromBirthDate('10-03-2010')).toThrow(RangeError)
    expect(() => ageFromBirthDate('2010-3-10')).toThrow(RangeError)
    expect(() => ageFromBirthDate('2010-02-30')).toThrow(RangeError)
    expect(() => ageFromBirthDate('2010-13-01')).toThrow(RangeError)
    expect(() => ageFromBirthDate('')).toThrow(RangeError)
  })

  it('menolak tanggal lahir di masa depan', () => {
    expect(() => ageFromBirthDate('2026-12-14', wib('2026-12-13T23:59'))).toThrow(RangeError)
  })
})

describe('accountModeFromAge', () => {
  it('batas 16 dan 18', () => {
    expect(accountModeFromAge(0)).toBe('rejected')
    expect(accountModeFromAge(15)).toBe('rejected')
    expect(accountModeFromAge(16)).toBe('student')
    expect(accountModeFromAge(17)).toBe('student')
    expect(accountModeFromAge(18)).toBe('adult')
    expect(accountModeFromAge(65)).toBe('adult')
  })

  it('nilai tidak valid ditolak', () => {
    expect(accountModeFromAge(Number.NaN)).toBe('rejected')
    expect(accountModeFromAge(-1)).toBe('rejected')
  })

  it('digabung dengan ageFromBirthDate tepat di hari ulang tahun', () => {
    const birth = '2010-03-10'
    expect(accountModeFromAge(ageFromBirthDate(birth, wib('2026-03-09T23:59')))).toBe('rejected')
    expect(accountModeFromAge(ageFromBirthDate(birth, wib('2026-03-10T00:00')))).toBe('student')
    expect(accountModeFromAge(ageFromBirthDate(birth, wib('2028-03-09T23:59')))).toBe('student')
    expect(accountModeFromAge(ageFromBirthDate(birth, wib('2028-03-10T00:00')))).toBe('adult')
  })
})

describe.each([
  ['canDirectMessage', canDirectMessage],
  ['canOneOnOneSession', canOneOnOneSession],
] as const)('%s', (_name, fn) => {
  it('boleh untuk mode yang sama', () => {
    expect(fn(adult, adult2)).toBe(true)
    expect(fn(student, student2)).toBe(true)
  })

  it('tidak boleh antara dewasa dan pelajar, dari dua arah', () => {
    expect(fn(adult, student)).toBe(false)
    expect(fn(student, adult)).toBe(false)
  })

  it('tidak boleh bila salah satu mode belum diketahui', () => {
    expect(fn(adult, unknown)).toBe(false)
    expect(fn(unknown, unknown)).toBe(false)
    expect(fn(null, adult)).toBe(false)
  })
})

describe('canSeeInPeopleSearch', () => {
  it('mode sama dan discoverable → terlihat', () => {
    expect(canSeeInPeopleSearch(adult, adult2)).toBe(true)
    expect(canSeeInPeopleSearch(student, student2)).toBe(true)
  })

  it('dewasa dan pelajar tidak saling terlihat', () => {
    expect(canSeeInPeopleSearch(adult, student)).toBe(false)
    expect(canSeeInPeopleSearch(student, adult)).toBe(false)
  })

  it('target yang tidak discoverable tidak terlihat', () => {
    expect(canSeeInPeopleSearch(adult, person('a3', 'adult', false))).toBe(false)
  })

  it('diri sendiri dan mode tidak diketahui tidak terlihat', () => {
    expect(canSeeInPeopleSearch(adult, adult)).toBe(false)
    expect(canSeeInPeopleSearch(adult, unknown)).toBe(false)
    expect(canSeeInPeopleSearch(unknown, adult)).toBe(false)
    expect(canSeeInPeopleSearch(null, adult)).toBe(false)
  })
})

describe('canSeeMeetupProposal', () => {
  it('tampil ke mode yang sama dengan pengirim', () => {
    expect(canSeeMeetupProposal(adult, 'adult')).toBe(true)
    expect(canSeeMeetupProposal(student, 'student')).toBe(true)
  })

  it('usulan dewasa tidak tampil ke pelajar, dan sebaliknya', () => {
    expect(canSeeMeetupProposal(student, 'adult')).toBe(false)
    expect(canSeeMeetupProposal(adult, 'student')).toBe(false)
  })

  it('mode tidak diketahui → tidak tampil', () => {
    expect(canSeeMeetupProposal(unknown, 'adult')).toBe(false)
    expect(canSeeMeetupProposal(adult, undefined)).toBe(false)
    expect(canSeeMeetupProposal(null, 'student')).toBe(false)
  })
})
