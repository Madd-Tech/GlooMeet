import { describe, expect, it } from 'vitest'
import { capacityError, cleanNote, countWords, memberOptions } from './groupSettings'
import { createMockDataset, MOCK_ADULT_UID, MOCK_STUDENT_UID } from './mockData'
import { createMockGroupsService } from './mockService'
import type { GroupActor } from './types'

function actor(uid: string): GroupActor {
  const profile = { accountMode: 'adult', displayName: uid, onboardingCompleted: true } as const
  return { uid, profile, viewer: { limited: false, profile } }
}
const owner = actor(MOCK_ADULT_UID)
const admin = actor('u-ayu')
const member = actor('u-bima')
const id = 'g-basis-data'
function setup() {
  const data = createMockDataset()
  return { data, s: createMockGroupsService({ data, latencyMs: 0 }) }
}

describe('Pengaturan grup', () => {
  it('menawarkan tindakan sesuai peran pengelola dan target', () => {
    expect(memberOptions('owner', 'member')).toEqual(['promote', 'transfer', 'remove'])
    expect(memberOptions('owner', 'admin')).toEqual(['demote', 'transfer', 'remove'])
    expect(memberOptions('admin', 'member')).toEqual(['remove'])
    expect(memberOptions('admin', 'admin')).toEqual([])
    expect(memberOptions('admin', 'owner')).toEqual([])
    expect(memberOptions('member', 'member')).toEqual([])
  })
  it('menolak permintaan tanpa mengubah jumlah anggota', async () => {
    const { s, data } = setup()
    const groupId = 'g-react-dasar'
    await s.rejectJoinRequest(actor(MOCK_STUDENT_UID), groupId, 'u-indra')
    expect(data.joinRequests[groupId][0]).toMatchObject({
      status: 'rejected',
      decidedBy: MOCK_STUDENT_UID,
    })
    expect((await s.getGroup(groupId))?.memberCount).toBe(4)
    await expect(
      s.acceptJoinRequest(actor(MOCK_STUDENT_UID), groupId, 'u-indra'),
    ).rejects.toMatchObject({ code: 'request_not_found' })
  })
  it('menghitung kata dengan spasi, baris baru dan tab', () => {
    expect(countWords('  satu\n dua   tiga\t')).toBe(3)
    expect(cleanNote('  ')).toBe('')
    expect(countWords(cleanNote('halo '.repeat(500))!)).toBe(500)
    expect(() => cleanNote('halo '.repeat(501))).toThrow('note_too_long')
  })
  it('memberi alasan spesifik untuk batas kapasitas', () => {
    expect(capacityError(3, 5)).toContain('5 anggota')
    expect(capacityError(3.1, 2)).toContain('bilangan bulat')
    expect(capacityError(5, 5)).toBeUndefined()
  })
  it('menyimpan info dan catatan bersama, atau menolak keduanya', async () => {
    const { s, data } = setup()
    const group = await s.getGroup(id)
    await expect(
      s.updateGroupSettings(owner, id, { name: 'Gagal' }, 'a '.repeat(501)),
    ).rejects.toMatchObject({ code: 'note_too_long' })
    expect(await s.getGroup(id)).toEqual(group)
    await expect(s.updateGroupSettings(member, id, {}, 'Tidak sah')).rejects.toMatchObject({
      code: 'forbidden',
    })
    await s.updateGroupSettings(admin, id, { name: 'SQL Malam' }, '  Halo  ')
    expect(data.notes[id]).toMatchObject({ text: 'Halo', updatedBy: admin.uid })
    await s.updateGroupSettings(owner, id, { capacity: 5 })
    expect(data.notes[id].text).toBe('Halo')
    await s.updateGroupSettings(owner, id, {}, '')
    expect(data.notes[id]).toBeUndefined()
  })
  it('admin tidak bisa mengeluarkan admin lain atau pemilik', async () => {
    const { s } = setup()
    for (const uid of ['u-hana', 'u-gita'])
      await expect(
        s.removeMember(actor(MOCK_STUDENT_UID), 'g-react-dasar', uid, { ban: true }),
      ).rejects.toMatchObject({ code: 'forbidden' })
  })
  it('menyimpan identitas saat melarang dan mengizinkan bergabung setelah dicabut', async () => {
    const { s, data } = setup()
    await s.removeMember(admin, id, member.uid, { ban: true })
    expect(data.bans[id][0].displayName).toBe('Bima Prakoso')
    await expect(s.revokeBan(actor('u-fajar'), id, member.uid)).rejects.toMatchObject({
      code: 'forbidden',
    })
    await expect(s.joinPublicGroup(member, id)).rejects.toMatchObject({ code: 'banned' })
    await s.revokeBan(admin, id, member.uid)
    await s.joinPublicGroup(member, id)
    expect((await s.getGroup(id))?.memberCount).toBe(5)
  })
  it('permintaan tetap ada setelah menjadi publik dan hanya satu diterima saat tersisa satu kursi', async () => {
    const { s, data } = setup()
    await s.updateGroupSettings(owner, id, { visibility: 'private', capacity: 6 })
    for (const uid of ['a', 'b']) await s.requestToJoin(actor(uid), id)
    await s.updateGroupSettings(admin, id, { visibility: 'public' })
    const result = await Promise.allSettled(
      ['a', 'b'].map((uid) => s.acceptJoinRequest(admin, id, uid)),
    )
    expect(result.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    expect(result.find((r) => r.status === 'rejected')).toMatchObject({ reason: { code: 'full' } })
    expect(data.joinRequests[id].filter((r) => r.status === 'pending')).toHaveLength(1)
    expect(data.members[id]).toHaveLength(6)
  })
})
