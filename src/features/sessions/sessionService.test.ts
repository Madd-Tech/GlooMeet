import { expect, it, vi } from 'vitest'
import { Timestamp } from 'firebase/firestore'
import { mockRepository } from './mockRepository'
import { createSessionService } from './sessionService'
import { day, minute, getSessionPhase } from './sessionRules'
import { now } from './clock'
import type { Subscription } from './sessionRepository'

function setup() {
  const base = now()
  const viewer = {
    uid: 'host',
    displayName: 'Bintang Senja',
    emailVerified: true,
    accountMode: 'student' as const,
  }
  const repo = mockRepository(viewer, base)
  const parent = { kind: 'group' as const, id: 'contoh' }
  const input = {
    parent,
    title: 'Persamaan',
    startAt: Timestamp.fromMillis(base + 30 * minute),
    minParticipants: 2,
    maxParticipants: 5,
    durationMinutes: 45,
    postToChat: true,
  }
  return { repo, api: createSessionService(repo), base, input, viewer }
}
function snapshot<T>(watch: Subscription<T>) {
  let result: T
  const stop = watch({
    next(value) {
      result = value
    },
    error: (err) => {
      throw err
    },
  })
  stop()
  return result!
}
it('mengumumkan sesi grup, mengubah waktu dan membatalkan', async () => {
  const { api, repo, input, base } = setup()
  const id = await api.createSession(input)
  const read = () => snapshot(repo.watch(id))!
  expect(read()).toMatchObject({
    goingUids: ['host'],
    status: 'scheduled',
    hostDisplayName: 'Bintang Senja',
    topic: 'Matematika',
  })
  expect(repo.messages.get(read().announcementMessageId!)).toMatchObject({
    type: 'session',
    sessionId: id,
    audience: 'all',
  })
  expect(repo.lastActivityAt).toEqual(read().createdAt)
  const range = { from: base, to: base + 60 * minute }
  const list = () => api.listSessionsForAgent(input.parent, range)
  expect(await list()).toContainEqual(expect.objectContaining({ id, goingCount: 1 }))
  await expect(api.updateSession(id, { maxParticipants: 9 })).rejects.toThrow()
  await api.updateSession(id, { durationMinutes: 90, meetingLink: 'https://example.org' })
  expect(read().endAt.toMillis()).toBe(base + 120 * minute)
  expect(read().meetingLinkSource).toBe('manual')
  await api.updateSession(id, { meetingLink: null })
  expect(read().meetingLink).toBeUndefined()
  await api.cancelSession(id)
  expect(await list()).not.toContainEqual(expect.objectContaining({ id }))
  await expect(api.rsvp(id, 'going')).rejects.toThrow()
})
it('chat pribadi maksimal berdua tanpa pengumuman grup', async () => {
  const { api, repo, input } = setup()
  const chat = { ...input, parent: { kind: 'chat' as const, id: 'contoh' } }
  await expect(api.createSession(chat)).rejects.toThrow()
  const id = await api.createSession({ ...chat, maxParticipants: 2 })
  expect(snapshot(repo.watch(id))?.topic).toBe(chat.title)
  expect(repo.messages.size).toBe(0)
})
it('mengirim pembaruan RSVP, berhenti setelah unsubscribe, lalu check-in tanpa RSVP', async () => {
  const { api, repo } = setup()
  const next = vi.fn()
  const stop = repo.watch('contoh')({ next, error: vi.fn() })
  await api.rsvp('contoh', 'not_going')
  expect(next).toHaveBeenLastCalledWith(
    expect.objectContaining({ goingUids: ['contoh-laras'], notGoingUids: ['host'] }),
  )
  await api.rsvp('contoh', 'going')
  stop()
  await api.clearRsvp('contoh')
  expect(next).toHaveBeenCalledTimes(3)
  const attempts = await Promise.allSettled([api.checkIn('contoh'), api.checkIn('contoh')])
  expect(attempts.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
  expect(snapshot(repo.watch('contoh'))?.goingUids).toContain('host')
  expect(snapshot(repo.watchMine('contoh', 'host'))).toMatchObject({
    method: 'button',
    confirmedUids: [],
  })
  await expect(api.clearRsvp('aktif')).rejects.toThrow()
})
it('menolak kapasitas di bawah jumlah ikut dan penandaan manual ketiga', async () => {
  const { api, repo } = setup()
  await api.markManual('contoh', 'contoh-bayu')
  await api.markManual('contoh', 'contoh-laras')
  await expect(api.markManual('contoh', 'contoh-bayu')).rejects.toThrow(/dua/)
  await expect(api.updateSession('contoh', { maxParticipants: 2 })).rejects.toThrow(/kurang/)
  expect(snapshot(repo.watch('contoh'))?.manualMarkCount).toBe(2)
  expect(snapshot(repo.watchAttendance('contoh'))).toHaveLength(2)
})
it('menyimpan konfirmasi sendiri dan mengabaikan UID yang tidak hadir', async () => {
  const { api, repo } = setup()
  await api.confirmAttendance(
    'konfirmasi',
    ['host', 'contoh-laras', 'contoh-laras', 'asing'],
    'yes',
  )
  const mine = snapshot(repo.watchMine('konfirmasi', 'host'))
  expect(mine).toMatchObject({ confirmedUids: ['contoh-laras'], topicFeedback: 'yes' })
  expect(mine).not.toHaveProperty('isValid')
  await expect(api.confirmAttendance('lampau', [])).rejects.toThrow()
})
it('menyediakan tujuh contoh dan semua fase dalam urutan waktu', () => {
  const { repo, base, viewer } = setup()
  const rows = snapshot(
    repo.watchList({ uid: viewer.uid, from: base - 3 * day, to: base + 8 * day }),
  )
  expect(rows.map((s) => getSessionPhase(s, base))).toEqual([
    'closed',
    'confirming',
    'live',
    'checkin_open',
    'upcoming',
    'cancelled',
    'upcoming',
  ])
})
