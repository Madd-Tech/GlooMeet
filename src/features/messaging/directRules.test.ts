import { expect, it } from 'vitest'
import { Timestamp } from 'firebase/firestore'
import type { ChatRequest } from '../../types'
import {
  canSendChatRequest,
  canSendDirectMessage,
  isUnread,
  remainingRequests,
  requestCooldownEndsAt,
  sessionReminderDue,
  validateRequestReason,
  type RequestContext,
} from './messagingRules'

const before = Date.parse('2026-12-15T23:59:59.999+07:00')
const me = { uid: 'a', accountMode: 'adult' as const }
const target = { ...me, uid: 'b' }
const ctx: RequestContext = {
  sharedGroups: [{ id: 'g' }],
  now: before,
  blockedEitherWay: false,
  sanction: null,
}
const request: ChatRequest = {
  id: 'a_b',
  fromUid: 'a',
  toUid: 'b',
  fromDisplayName: 'Ranu',
  originGroupId: 'g',
  originGroupName: 'Diskusi',
  reason: 'Diskusi materi',
  status: 'pending',
  createdAt: Timestamp.fromMillis(before),
}
const check = (patch: Partial<RequestContext>) =>
  canSendChatRequest(me, target, { ...ctx, ...patch })

it.each([9, 10, 150, 151])('alasan sepanjang %i karakter', (n) => {
  expect(validateRequestReason('a'.repeat(n)) === null).toBe(n >= 10 && n <= 150)
})
it.each([
  'wa.me/62812345678',
  'belajar.id',
  'https://contoh.com',
  'tes@contoh.org',
  '08 12 3456 7890',
  '+62 812 3456 7890',
])('menolak kontak %s', (value) => {
  expect(validateRequestReason('Coba cek ' + value)).toBe(
    'Jangan sertakan link atau kontak pribadi di permintaan.',
  )
})
it('membatasi kalimat dan baris', () => {
  expect(validateRequestReason('Halo kamu. Ayo belajar.')).toBeTruthy()
  expect(validateRequestReason('Belajar\nbersama')).toBeTruthy()
  expect(validateRequestReason('Bahas soal nomor 2 bersama yuk!')).toBeNull()
})
it('memeriksa identitas, mode akun, grup, sanksi dan blok', () => {
  expect(canSendChatRequest(me, me, ctx)).toBe('self')
  expect(canSendChatRequest({ ...me, emailVerified: false }, target, ctx)).toBe('limited_mode')
  expect(canSendChatRequest(me, { ...target, accountMode: 'student' }, ctx)).toBe('adult_student')
  expect(check({ sharedGroups: [] })).toBe('no_shared_group')
  expect(check({ blockedEitherWay: true })).toBe('blocked')
  expect(check({ sanction: { level: 'ban' } })).toBe('sanctioned')
  expect(check({ outgoing: request })).toBe('pending_exists')
  expect(check({ incoming: request })).toBe('incoming_pending')
})
it('memperbolehkan permintaan kelima dan reset pada tengah malam WIB', () => {
  const quota = { day: '2026-12-15', count: 5 }
  expect(check({ quota: { ...quota, count: 4 } })).toBe('ok')
  expect(check({ quota })).toBe('quota')
  expect(remainingRequests(quota, before + 1)).toBe(5)
  expect(check({ quota, now: before + 1 })).toBe('ok')
})
it('berakhir tepat tujuh hari sejak ditolak', () => {
  const outgoing = {
    ...request,
    status: 'rejected' as const,
    respondedAt: Timestamp.fromMillis(before),
  }
  const end = before + 7 * 86400000
  expect(requestCooldownEndsAt(request)).toBeNull()
  expect(requestCooldownEndsAt(outgoing)).toBe(end)
  expect(check({ outgoing, now: end - 1 })).toBe('cooldown')
  expect(check({ outgoing, now: end })).toBe('ok')
})
it('hanya peserta aktif yang dapat mengirim pesan', () => {
  const chat = { participantIds: ['a', 'b'] as [string, string] }
  expect(canSendDirectMessage(chat, me, ctx)).toBe('ok')
  expect(canSendDirectMessage(chat, { uid: 'mod' }, ctx)).toBe('not_participant')
  expect(canSendDirectMessage(chat, me, { ...ctx, blockedEitherWay: true })).toBe('blocked')
  expect(canSendDirectMessage(chat, me, { ...ctx, sanction: { level: 'ban' } })).toBe('sanctioned')
})
it('mengabaikan pesan sendiri dan penanda yang setara', () => {
  const t = Timestamp.now()
  expect(isUnread(t, 'a', undefined, 'a')).toBe(false)
  expect(isUnread(t, 'b', undefined, 'a')).toBe(true)
  expect(isUnread(t, 'b', { lastReadAt: t }, 'a')).toBe(false)
  expect(isUnread(t, undefined, undefined, 'a')).toBe(false)
})
it('pengingat tepat 60 menit hingga sebelum mulai', () => {
  const session = {
    status: 'scheduled' as const,
    goingUids: ['a'],
    startAt: Timestamp.fromMillis(before),
  }
  for (const delta of [-1, 0, 1, 3600000, 3600001])
    expect(sessionReminderDue(session, 'a', before - delta)).toBe(delta > 0 && delta <= 3600000)
  expect(sessionReminderDue(session, 'b', before - 1)).toBe(false)
  expect(sessionReminderDue({ ...session, status: 'cancelled' }, 'a', before - 1)).toBe(false)
})
