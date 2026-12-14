import { describe, expect, it } from 'vitest'
import { validateNewPassword } from '../../features/auth/validation'
import { formatCountdown, passwordChecks } from './authDisplay'

describe('formatCountdown', () => {
  it('menulis menit:detik dengan dua digit detik', () => {
    expect(formatCountdown(28)).toBe('0:28')
    expect(formatCountdown(60)).toBe('1:00')
    expect(formatCountdown(5)).toBe('0:05')
    expect(formatCountdown(0)).toBe('0:00')
    expect(formatCountdown(-3)).toBe('0:00')
  })
})

describe('passwordChecks', () => {
  it.each(['', 'abc', 'abcdefgh', '12345678', 'abc12', 'abcd1234', 'ÄÖÜäöü12', 'password1'])(
    'semua syarat terpenuhi tepat saat validateNewPassword lolos: %s',
    (value) => {
      const allOk = passwordChecks(value).every((c) => c.ok)
      expect(allOk).toBe(validateNewPassword(value) === null)
    },
  )
})
