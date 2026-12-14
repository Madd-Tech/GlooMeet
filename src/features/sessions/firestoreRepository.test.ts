import { expect, it, vi } from 'vitest'
import { firestoreRepository } from './firestoreRepository'
import { registerConfirmationExtension } from './confirmationExtension'
import { mockData } from './mockData'
import { now } from './clock'

const { batch, readSession, readRecords } = vi.hoisted(() => ({
  batch: { update: vi.fn(), commit: vi.fn() },
  readSession: vi.fn(),
  readRecords: vi.fn(),
}))
vi.mock('../../lib/firebase', () => ({ db: {}, auth: {} }))
vi.mock('../../lib/firestore/paths', () => ({
  session: (id: string) => id,
  sessionAttendanceCol: (id: string) => id,
  sessionAttendance: (id: string, uid: string) => [id, uid],
}))
vi.mock('firebase/firestore', async (importOriginal) => ({
  ...(await importOriginal<typeof import('firebase/firestore')>()),
  getDoc: readSession,
  getDocs: readRecords,
  writeBatch: () => batch,
}))
it('menjalankan extension sebelum commit batch yang sama dan membatalkan commit jika gagal', async () => {
  const s = mockData(
    { uid: 'host', displayName: 'Bintang', accountMode: 'adult', emailVerified: true },
    now(),
  ).sessions.get('konfirmasi')!
  readSession.mockResolvedValue({ data: () => s })
  readRecords.mockResolvedValue({ docs: [] })
  const confirm = () =>
    firestoreRepository.confirm(s.id, 'host', () => ({ confirmedUids: ['lain'] }))
  const extension = vi.fn(() => {
    expect(batch.commit).not.toHaveBeenCalled()
  })
  const remove = registerConfirmationExtension(extension)
  try {
    await confirm()
    expect(extension).toHaveBeenCalledWith(batch, s, ['lain'], 'host')
    expect(batch.update).toHaveBeenCalledWith(
      [s.id, 'host'],
      expect.objectContaining({ confirmedUids: ['lain'], confirmedAt: expect.anything() }),
    )
    expect(batch.commit).toHaveBeenCalledTimes(1)
  } finally {
    remove()
  }
  const reset = registerConfirmationExtension(() => {
    throw Error('Gagal')
  })
  try {
    await expect(confirm()).rejects.toThrow('Gagal')
    expect(batch.commit).toHaveBeenCalledTimes(1)
  } finally {
    reset()
  }
})
