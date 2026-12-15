import { expect, it } from 'vitest'
import { parseClock } from './clock'
it('membaca waktu simulasi sebagai WIB', () => {
  expect(parseClock('2026-12-17T19:10')).toBe(Date.parse('2026-12-17T12:10Z'))
  expect(parseClock('2026-02-30T19:10')).toBeUndefined()
  expect(parseClock(null)).toBeUndefined()
})
