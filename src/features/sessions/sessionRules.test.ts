import { describe, it, expect } from 'vitest'
import { Timestamp } from 'firebase/firestore'
import type { Session, Attendance } from '../../types'
import {
  canCreateSession,
  validateSessionInput,
  meetDurationWarning,
  getSessionPhase,
  canCheckIn,
  canRsvp,
  computeAttendanceResult,
  findConflicts,
  minute,
  day,
} from './sessionRules'
const start = Date.parse('2026-12-17T23:45:00+07:00')
const at = (offset: number) => Timestamp.fromMillis(start + offset * minute)
const s: Session = {
  id: 'a',
  parent: { kind: 'group', id: 'g' },
  title: 'Aljabar',
  topic: 'Matematika',
  hostId: 'a',
  hostDisplayName: 'A',
  goingUids: ['a', 'b'],
  notGoingUids: [],
  maxParticipants: 2,
  minParticipants: 2,
  startAt: at(0),
  endAt: at(60),
  durationMinutes: 60,
  status: 'scheduled',
  manualMarkCount: 0,
  createdAt: at(-60),
  meetStatus: 'none',
}
const cancelled: Session = { ...s, status: 'cancelled' }
const chat: Session = { ...s, parent: { kind: 'chat', id: 'c' } }
const attendance = (
  uid: string,
  confirmedUids: string[] = [],
  method: Attendance['method'] = 'button',
): Attendance => ({ uid, displayName: uid, confirmedUids, method, checkedInAt: at(0) })
describe('izin sesi', () => {
  const viewer = { uid: 'a', displayName: 'A', accountMode: 'adult' as const, emailVerified: true }
  const group = { id: 'g', ownerId: 'z', topic: 'Kuis', capacity: 2 }
  const member = { uid: 'a', role: 'member' as const }
  it('membatasi anggota dan sanksi', () => {
    expect(canCreateSession(viewer, s.parent, member, group)).toBe(false)
    expect(
      canCreateSession(viewer, s.parent, member, { ...group, sessionCreatePolicy: 'members' }),
    ).toBe(true)
    for (const role of ['admin', 'owner'] as const) {
      expect(canCreateSession(viewer, s.parent, { ...member, role }, group)).toBe(true)
      expect(canCreateSession(viewer, s.parent, { ...member, role, sanctioned: true }, group)).toBe(
        false,
      )
      expect(
        canCreateSession({ ...viewer, emailVerified: false }, s.parent, { ...member, role }, group),
      ).toBe(false)
    }
  })
  it('mensyaratkan dua peserta dengan mode sama', () => {
    const b = { ...viewer, uid: 'b' }
    expect(canCreateSession(viewer, { ...chat.parent, participants: [viewer, b] })).toBe(true)
    expect(
      canCreateSession(viewer, {
        ...chat.parent,
        participants: [viewer, { ...b, accountMode: 'student' }],
      }),
    ).toBe(false)
    expect(canCreateSession(viewer, { ...chat.parent, participants: [b, b] })).toBe(false)
  })
})
describe('validasi', () => {
  const opts = { groupCapacity: 2, now: at(-15) }
  it.each([29, 30, 31, 180, 181])('durasi %i', (durationMinutes) => {
    expect(!!validateSessionInput({ ...s, durationMinutes }, opts).durationMinutes).toBe(
      ![30, 180].includes(durationMinutes),
    )
  })
  it('batas waktu, kapasitas, judul, tautan dan Meet', () => {
    expect(validateSessionInput(s, opts)).toEqual({})
    expect(
      validateSessionInput(
        { ...s, title: 'abc', meetingLink: 'https://example.org' },
        { ...opts, now: start - 60 * day },
      ),
    ).toEqual({})
    for (const now of [start - 60 * day - 1, start - 15 * minute + 1])
      expect(validateSessionInput(s, { ...opts, now }).startAt).toBeTruthy()
    for (const title of ['ab', 'a'.repeat(81)])
      expect(validateSessionInput({ ...s, title }, opts).title).toBeTruthy()
    expect(validateSessionInput({ ...s, minParticipants: 1 }, opts).minParticipants).toBeTruthy()
    expect(validateSessionInput({ ...s, minParticipants: 3 }, opts).maxParticipants).toBeTruthy()
    expect(
      validateSessionInput({ ...chat, maxParticipants: 3 }, { ...opts, groupCapacity: 100 })
        .maxParticipants,
    ).toBeTruthy()
    expect(
      validateSessionInput({ ...s, meetingLink: 'http://example.org' }, opts).meetingLink,
    ).toBeTruthy()
    expect([
      meetDurationWarning(60, 3),
      meetDurationWarning(61, 2),
      meetDurationWarning(61, 3),
    ]).toEqual([false, false, true])
  })
})
it('fase dan check-in lintas tengah malam WIB', () => {
  for (const [offset, phase, check] of [
    [-16, 'upcoming', 'too_early'],
    [-15, 'checkin_open', 'ok'],
    [0, 'live', 'ok'],
    [30, 'live', 'ok'],
    [31, 'live', 'too_late'],
    [60, 'confirming', 'too_late'],
    [1499, 'confirming', 'too_late'],
    [1500, 'closed', 'too_late'],
  ] as const) {
    expect(getSessionPhase(s, at(offset))).toBe(phase)
    expect(canCheckIn(s, 'a', at(offset))).toBe(check)
  }
  expect(canCheckIn({ ...s, endAt: at(30) }, 'a', at(30))).toBe('too_late')
  expect(canCheckIn(s, 'a', start, attendance('a'))).toBe('already')
  expect(canCheckIn(s, 'c', start)).toBe('full')
  expect(canRsvp(s, 'c', at(-1))).toBe('full')
  expect(canRsvp(s, 'a', at(-1))).toBe('ok')
  expect(canRsvp(s, 'a', start)).toBe('closed')
  expect(getSessionPhase(cancelled, start)).toBe('cancelled')
  expect(canRsvp(cancelled, 'a', start)).toBe('cancelled')
  expect(canCheckIn(cancelled, 'a', start)).toBe('cancelled')
})
it('mengabaikan konfirmasi diri, duplikat dan UID tanpa kehadiran', () => {
  const a = attendance('a', ['a', 'b', 'b', 'c'])
  expect(computeAttendanceResult(s, [a, attendance('b')]).validUids).toEqual(['b'])
  expect(computeAttendanceResult(chat, [a, attendance('b')]).validUids).toEqual([])
  expect(computeAttendanceResult(chat, [a, attendance('b', ['a'])])).toMatchObject({
    happened: true,
    pairs: [['a', 'b']],
  })
  expect(computeAttendanceResult(s, [a, attendance('b', ['a'], 'manual')])).toMatchObject({
    happened: true,
    manualUids: ['b'],
    pairs: [],
  })
})
it('hanya bentrok jika waktu tumpang tindih', () => {
  expect(findConflicts({ startAt: at(20), endAt: at(90) }, [s, cancelled])).toEqual([s])
  expect(findConflicts({ startAt: at(60), endAt: at(90) }, [s])).toEqual([])
  expect(findConflicts(s, [s])).toEqual([])
})
