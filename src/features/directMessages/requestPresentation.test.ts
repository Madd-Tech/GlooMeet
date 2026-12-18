import { it, expect } from 'vitest'
import { checkReason, requestNotice, requestPath } from './requestPresentation'

it.each([9, 10, 120, 121, 150])('membatasi alasan pada formulir untuk %i karakter', (length) => {
  expect(checkReason('a'.repeat(length)) === null).toBe(length >= 10 && length <= 120)
})
it('menghitung emoji dan menolak kontak atau alasan beberapa baris', () => {
  expect(checkReason('🙂'.repeat(120))).toBeNull()
  for (const reason of [
    'Kirim ke wa.me/nomor',
    'Chat 0812 3456 7890 ya',
    'Boleh diskusi?\nMalam ini?',
    'Belajar dulu. Lalu latihan.',
  ])
    expect(checkReason(reason)).toBeTruthy()
})
it('menampilkan waktu kirim ulang di WIB dan menyandikan rute', () => {
  expect(requestNotice('quota', new Date('2026-12-16T17:00:00Z'))).toContain('00.00 WIB')
  expect(requestPath('nama #1', 'A&B')).toBe('/pesan/permintaan/nama%20%231?grup=A%26B')
})
