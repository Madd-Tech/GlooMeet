import { describe, expect, it } from 'vitest'
import { Timestamp } from 'firebase/firestore'
import { GroupError, joinErrorMessage } from './groupErrors'
import type { GroupViewer } from './groupRules'
import { joinAction, type JoinActionInput } from './joinState'

const complete = { onboardingCompleted: true }
const adult: GroupViewer = { profile: { ...complete, accountMode: 'adult' }, limited: false }
const student: GroupViewer = { profile: { ...complete, accountMode: 'student' }, limited: false }
const limited: GroupViewer = { profile: { ...complete, accountMode: 'adult' }, limited: true }

const publicGroup = { visibility: 'public', studentOnly: false, capacity: 30, memberCount: 12 } as const
const privateGroup = { ...publicGroup, visibility: 'private' } as const
const none: JoinActionInput = { isBanned: false, joinRequestStatus: null }

describe('joinAction', () => {
  it('grup publik → gabung, privat → minta bergabung', () => {
    expect(joinAction(adult, publicGroup, none).kind).toBe('join')
    expect(joinAction(adult, privateGroup, none).kind).toBe('request')
  })

  it('anggota → buka chat, walau grup penuh', () => {
    const full = { ...publicGroup, memberCount: 30 }
    expect(joinAction(adult, full, { ...none, isMember: true }).kind).toBe('member')
  })

  it('permintaan pending tetap bisa dibatalkan', () => {
    expect(joinAction(adult, privateGroup, { ...none, joinRequestStatus: 'pending' }).kind).toBe('pending')
  })

  it('permintaan yang ditolak boleh dikirim lagi', () => {
    expect(joinAction(adult, privateGroup, { ...none, joinRequestStatus: 'rejected' }).kind).toBe('request')
  })

  it('penuh → tombol nonaktif', () => {
    expect(joinAction(adult, { ...publicGroup, memberCount: 30 }, none).kind).toBe('full')
  })

  it('mode terbatas → verifikasi email', () => {
    expect(joinAction(limited, publicGroup, none).kind).toBe('verify')
  })

  it('dilarang, disanksi, atau khusus pelajar → keterangan tanpa tombol', () => {
    expect(joinAction(adult, publicGroup, { ...none, isBanned: true })).toEqual({
      kind: 'blocked',
      reason: 'banned',
    })
    const until = Timestamp.fromMillis(Date.now() + 86_400_000)
    expect(
      joinAction(adult, publicGroup, { ...none, sanction: { level: 'suspend_7d', until } }),
    ).toEqual({ kind: 'blocked', reason: 'sanctioned' })
    const studentOnly = { ...publicGroup, studentOnly: true }
    expect(joinAction(adult, studentOnly, none)).toEqual({ kind: 'blocked', reason: 'student_only' })
    expect(joinAction(student, studentOnly, none).kind).toBe('join')
  })
})

describe('joinErrorMessage', () => {
  it('penuh saat menekan Gabung → "baru saja penuh"', () => {
    expect(joinErrorMessage(new GroupError('full'))).toMatch(/baru saja penuh/)
  })

  it('kode lain memakai pesan umum grup', () => {
    expect(joinErrorMessage(new GroupError('banned'))).toBe('Kamu tidak bisa bergabung lagi ke grup ini.')
    expect(joinErrorMessage(new Error('jaringan'))).toMatch(/Coba lagi/)
  })
})
