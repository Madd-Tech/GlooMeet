import { describe, expect, it } from 'vitest'
import type { AccountMode } from '../../types'
import { isGroupError } from './groupErrors'
import { createMockDataset, MOCK_ADULT_UID, MOCK_STUDENT_UID } from './mockData'
import { createMockGroupsService } from './mockService'
import type {
  CreateBlockers,
  GroupActor,
  GroupJoinRequestDoc,
  GroupMemberDoc,
  GroupsService,
  JoinBlockers,
  Membership,
  MessageDoc,
  NewGroup,
} from './types'

const NOW = new Date('2026-03-10T15:00:00+07:00').getTime()

function actor(uid: string, accountMode: AccountMode, displayName = 'Penguji'): GroupActor {
  const profile = { displayName, accountMode, onboardingCompleted: true }
  return { uid, profile, viewer: { profile, limited: false } }
}

const rizky = actor(MOCK_ADULT_UID, 'adult', 'Rizky Pratama')
const nabila = actor(MOCK_STUDENT_UID, 'student', 'Nabila Putri')
const newcomer = actor('u-baru', 'adult', 'Pengguna Baru')

function setup(now = () => NOW): GroupsService {
  return createMockGroupsService({ data: createMockDataset(NOW), latencyMs: 0, now })
}

async function expectError(promise: Promise<unknown>, code: Parameters<typeof isGroupError>[1]) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  )
  expect(isGroupError(error, code), `harusnya GroupError ${code}, dapat ${String(error)}`).toBe(
    true,
  )
}

/** Nilai pertama dari listener watch*. */
function first<T>(subscribe: (next: (value: T) => void) => () => void): Promise<T> {
  return new Promise((resolve) => {
    const stop = subscribe((value) => {
      stop()
      resolve(value)
    })
  })
}

const draft: NewGroup = {
  name: 'Fisika Dasar',
  topic: 'Fisika',
  targetLevel: 'university',
  description: '',
  visibility: 'public',
  studentOnly: false,
  capacity: 10,
}

describe('mockService: filter Jelajah', () => {
  it('filter jenjang ikut menampilkan grup Campuran', async () => {
    const page = await setup().listGroups(rizky.viewer, { level: 'university', pageSize: 50 })
    const levels = new Set(page.groups.map((g) => g.targetLevel))
    expect(levels.has('university')).toBe(true)
    expect(levels.has('mixed')).toBe(true)
    expect([...levels].every((l) => l === 'university' || l === 'mixed')).toBe(true)
  })

  it('lebih dari 20 grup untuk akun dewasa, jadi ada halaman kedua', async () => {
    const page = await setup().listGroups(rizky.viewer, { pageSize: 20 })
    expect(page.groups).toHaveLength(20)
    expect(page.nextCursor).not.toBeNull()
  })
})

describe('mockService: data contoh', () => {
  it('memberCount sama dengan jumlah anggota', () => {
    const data = createMockDataset(NOW)
    for (const g of data.groups) expect(g.memberCount).toBe(data.members[g.id].length)
  })

  it('akun dewasa tidak melihat grup khusus pelajar, pelajar melihat', async () => {
    const service = setup()
    const adultPage = await service.listGroups(rizky.viewer)
    const studentPage = await service.listGroups(nabila.viewer)
    expect(adultPage.groups.some((g) => g.studentOnly)).toBe(false)
    expect(studentPage.groups.some((g) => g.studentOnly)).toBe(true)
  })

  it('mode terbatas hanya melihat grup publik biasa', async () => {
    const service = setup()
    const page = await service.listGroups({ profile: null, limited: true })
    expect(page.groups.length).toBeGreaterThan(0)
    expect(page.groups.every((g) => g.visibility === 'public' && !g.studentOnly)).toBe(true)
  })

  it('paginasi dengan cursor', async () => {
    const service = setup()
    const one = await service.listGroups(rizky.viewer, { pageSize: 3 })
    const two = await service.listGroups(rizky.viewer, { pageSize: 3, cursor: one.nextCursor })
    expect(one.groups).toHaveLength(3)
    expect(one.nextCursor).not.toBeNull()
    expect(two.groups.map((g) => g.id)).not.toContain(one.groups[0].id)
  })
})

describe('mockService: bergabung dan keluar', () => {
  it('gabung grup publik menambah anggota dan memberCount', async () => {
    const service = setup()
    await service.joinPublicGroup(rizky, 'g-statistika')
    const group = await service.getGroup('g-statistika')
    expect(group?.memberCount).toBe(5)
    const member = await first<GroupMemberDoc | null>((next) =>
      service.watchMember('g-statistika', rizky.uid, next),
    )
    expect(member?.role).toBe('member')
    expect(member?.displayName).toBe('Rizky Pratama')
  })

  it('grup penuh menolak', async () => {
    await expectError(setup().joinPublicGroup(rizky, 'g-kalkulus-penuh'), 'full')
  })

  it('dua orang menekan Gabung bersamaan saat sisa satu kursi: hanya satu yang masuk', async () => {
    const service = setup()
    const groupId = await service.createGroup(newcomer, { ...draft, capacity: 2 })
    const dimas = actor('u-dimas', 'adult')
    const results = await Promise.allSettled([
      service.joinPublicGroup(rizky, groupId),
      service.joinPublicGroup(dimas, groupId),
    ])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const rejected = results.find((r) => r.status === 'rejected')
    expect(isGroupError(rejected?.reason, 'full')).toBe(true)
    expect((await service.getGroup(groupId))?.memberCount).toBe(2)
  })

  it('watchJoinBlockers membaca ban grup dan sanksi', async () => {
    const service = setup()
    const banned = await first<JoinBlockers>((next) =>
      service.watchJoinBlockers('g-basis-data', 'u-nanda', next),
    )
    expect(banned.isBanned).toBe(true)
    const clean = await first<JoinBlockers>((next) =>
      service.watchJoinBlockers('g-statistika', rizky.uid, next),
    )
    expect(clean).toEqual({ isBanned: false, sanction: null })
  })

  it('khusus pelajar menolak akun dewasa', async () => {
    const service = setup()
    await expectError(service.joinPublicGroup(rizky, 'g-biologi-pelajar'), 'student_only')
    await service.joinPublicGroup(nabila, 'g-biologi-pelajar')
  })

  it('grup privat harus lewat permintaan', async () => {
    await expectError(setup().joinPublicGroup(rizky, 'g-ielts'), 'forbidden')
  })

  it('user yang dikeluarkan permanen tidak bisa gabung lagi', async () => {
    await expectError(setup().joinPublicGroup(actor('u-nanda', 'adult'), 'g-basis-data'), 'banned')
  })

  it('keluar mengurangi memberCount, pemilik harus pindah kepemilikan dulu', async () => {
    const service = setup()
    await service.leaveGroup(rizky, 'g-react-dasar')
    expect((await service.getGroup('g-react-dasar'))?.memberCount).toBe(3)
    await expectError(service.leaveGroup(rizky, 'g-basis-data'), 'owner_must_transfer')
  })
})

describe('mockService: permintaan bergabung', () => {
  it('minta, diterima admin, jadi anggota', async () => {
    const service = setup()
    await service.requestToJoin(rizky, 'g-ielts', 'Mau latihan speaking')
    const request = await first<GroupJoinRequestDoc | null>((next) =>
      service.watchJoinRequest('g-ielts', rizky.uid, next),
    )
    expect(request?.status).toBe('pending')

    const joko = actor('u-joko', 'adult')
    await service.acceptJoinRequest(joko, 'g-ielts', rizky.uid)
    expect((await service.getGroup('g-ielts'))?.memberCount).toBe(3)
    const after = await first<GroupJoinRequestDoc | null>((next) =>
      service.watchJoinRequest('g-ielts', rizky.uid, next),
    )
    expect(after?.status).toBe('approved')
  })

  it('anggota biasa tidak bisa menerima permintaan', async () => {
    await expectError(setup().acceptJoinRequest(rizky, 'g-react-dasar', 'u-indra'), 'forbidden')
  })

  it('batalkan permintaan', async () => {
    const service = setup()
    await service.requestToJoin(rizky, 'g-ielts')
    await service.cancelJoinRequest(rizky, 'g-ielts')
    expect(
      await first<GroupJoinRequestDoc | null>((next) =>
        service.watchJoinRequest('g-ielts', rizky.uid, next),
      ),
    ).toBeNull()
  })
})

describe('mockService: buat grup', () => {
  it('pembuat jadi pemilik dengan memberCount 1', async () => {
    const service = setup()
    const id = await service.createGroup(newcomer, draft)
    const group = await service.getGroup(id)
    expect(group).toMatchObject({ ownerId: newcomer.uid, memberCount: 1, name: 'Fisika Dasar' })
  })

  it('maksimal 3 grup per hari WIB, hari berikutnya boleh lagi', async () => {
    let now = NOW
    const service = setup(() => now)
    for (let i = 0; i < 3; i++) await service.createGroup(newcomer, draft)
    await expectError(service.createGroup(newcomer, draft), 'quota_exceeded')
    now = new Date('2026-03-11T00:00:00+07:00').getTime()
    await service.createGroup(newcomer, draft)
  })

  it('kapasitas di luar 2–100 ditolak', async () => {
    const service = setup()
    await expectError(service.createGroup(newcomer, { ...draft, capacity: 1 }), 'invalid_capacity')
    await expectError(
      service.createGroup(newcomer, { ...draft, capacity: 101 }),
      'invalid_capacity',
    )
  })

  it('watchCreateBlockers mengikuti kuota hari ini', async () => {
    const service = setup()
    const before = await first<CreateBlockers>((next) =>
      service.watchCreateBlockers(newcomer.uid, next),
    )
    expect(before.quota).toBeNull()
    await service.createGroup(newcomer, draft)
    const after = await first<CreateBlockers>((next) =>
      service.watchCreateBlockers(newcomer.uid, next),
    )
    expect(after.quota).toEqual({ day: '2026-03-10', count: 1 })
  })

  it('pemilik tersimpan sebagai anggota dengan data dari profil', async () => {
    const service = setup()
    const id = await service.createGroup(rizky, draft)
    const members = await first<GroupMemberDoc[]>((next) => service.watchMembers(id, next))
    expect(members).toEqual([
      expect.objectContaining({
        uid: rizky.uid,
        role: 'owner',
        displayName: 'Rizky Pratama',
        accountMode: 'adult',
      }),
    ])
  })

  it('yang sedang disanksi tidak bisa membuat grup', async () => {
    const data = createMockDataset(NOW)
    data.sanctions[newcomer.uid] = {
      uid: newcomer.uid,
      level: 'suspend_7d',
      until: { toMillis: () => NOW + 1, toDate: () => new Date(NOW + 1) } as never,
      history: [],
      updatedAt: { toMillis: () => NOW } as never,
    }
    const service = createMockGroupsService({ data, latencyMs: 0, now: () => NOW })
    await expectError(service.createGroup(newcomer, draft), 'sanctioned')
  })

  it('grup serupa: topik dan jenjang sama, sesuai yang boleh dilihat', async () => {
    const service = setup()
    const forAdult = await service.findSimilarGroups(rizky.viewer, 'Biologi', 'sma_smk')
    const forStudent = await service.findSimilarGroups(nabila.viewer, 'Biologi', 'sma_smk')
    expect(forAdult.some((g) => g.studentOnly)).toBe(false)
    expect(forStudent.map((g) => g.id)).toContain('g-biologi-pelajar')
    expect(await service.findSimilarGroups(rizky.viewer, 'Basis Data', 'sma_smk')).toEqual([])
    expect(
      (await service.findSimilarGroups(rizky.viewer, 'Basis Data', 'university')).length,
    ).toBeGreaterThan(0)
  })

  it('opsi khusus pelajar hanya untuk akun pelajar', async () => {
    const service = setup()
    await expectError(service.createGroup(newcomer, { ...draft, studentOnly: true }), 'forbidden')
    await service.createGroup(nabila, { ...draft, studentOnly: true })
  })
})

describe('mockService: peran dan pengaturan', () => {
  it('admin tidak bisa mengeluarkan admin lain; pemilik bisa', async () => {
    const service = setup()
    const ayu = actor('u-ayu', 'adult')
    await expectError(service.removeMember(ayu, 'g-basis-data', rizky.uid), 'forbidden')
    await service.removeMember(ayu, 'g-basis-data', 'u-bima')
    await service.removeMember(rizky, 'g-basis-data', 'u-ayu', { ban: true })
    expect((await service.getGroup('g-basis-data'))?.memberCount).toBe(3)
    await expectError(service.joinPublicGroup(ayu, 'g-basis-data'), 'banned')
  })

  it('pindah kepemilikan: pemilik lama jadi admin', async () => {
    const service = setup()
    await service.transferOwnership(rizky, 'g-basis-data', 'u-citra')
    const members = await first<GroupMemberDoc[]>((next) =>
      service.watchMembers('g-basis-data', next),
    )
    expect(members.find((m) => m.uid === 'u-citra')?.role).toBe('owner')
    expect(members.find((m) => m.uid === rizky.uid)?.role).toBe('admin')
    expect((await service.getGroup('g-basis-data'))?.ownerId).toBe('u-citra')
  })

  it('kapasitas tidak boleh di bawah jumlah anggota', async () => {
    const service = setup()
    await expectError(
      service.updateGroupSettings(rizky, 'g-basis-data', { capacity: 4 }),
      'invalid_capacity',
    )
    await service.updateGroupSettings(rizky, 'g-basis-data', {
      capacity: 5,
      name: '  Basis Data  ',
    })
    expect((await service.getGroup('g-basis-data'))?.name).toBe('Basis Data')
  })
})

describe('mockService: pesan', () => {
  it('pesan baru langsung sampai ke listener', async () => {
    const service = setup()
    const seen: string[] = []
    const stop = service.watchMessages('g-basis-data', { mode: 'adult' }, (list) =>
      seen.push(list.at(-1)!.id),
    )
    await Promise.resolve()
    const sentId = await service.sendMessage(rizky, 'g-basis-data', 'Halo semua')
    stop()
    await service.sendMessage(rizky, 'g-basis-data', 'Sesudah berhenti')
    expect(seen).toEqual(['g-basis-data-m15', sentId])
  })

  it('bukan anggota tidak bisa mengirim; pesan kosong ditolak', async () => {
    const service = setup()
    await expectError(service.sendMessage(newcomer, 'g-basis-data', 'Halo'), 'not_member')
    await expectError(service.sendMessage(rizky, 'g-basis-data', '   '), 'invalid_input')
  })

  it('yang sedang dibisukan tidak bisa mengirim', async () => {
    const data = createMockDataset(NOW)
    data.sanctions[rizky.uid] = {
      uid: rizky.uid,
      level: 'mute_24h',
      until: { toMillis: () => NOW + 1, toDate: () => new Date(NOW + 1) } as never,
      history: [],
      updatedAt: { toMillis: () => NOW } as never,
    }
    const service = createMockGroupsService({ data, latencyMs: 0, now: () => NOW })
    await expectError(service.sendMessage(rizky, 'g-basis-data', 'Halo'), 'cannot_send')
  })

  it('hanya admin atau pemilik boleh menghapus, termasuk untuk pesan sendiri', async () => {
    const service = setup()
    const bima = actor('u-bima', 'adult')
    await expectError(service.deleteMessage(bima, 'g-basis-data', 'g-basis-data-m02'), 'forbidden')
    await expectError(service.deleteMessage(bima, 'g-basis-data', 'g-basis-data-m01'), 'forbidden')
    await service.deleteMessage(rizky, 'g-basis-data', 'g-basis-data-m02')
    const list = await first<MessageDoc[]>((next) =>
      service.watchMessages('g-basis-data', { mode: 'adult' }, next),
    )
    const deleted = list.find((m) => m.id === 'g-basis-data-m02')
    expect(deleted?.deletedBy).toBe(rizky.uid)
    expect(deleted && 'text' in deleted ? deleted.text : null).toBe('')
  })

  it('useMyGroups: keanggotaan user dummy', async () => {
    const service = setup()
    const list = await first<Membership[]>((next) => service.watchMyMemberships(rizky.uid, next))
    expect(list.map((m) => m.groupId).sort()).toEqual(['g-basis-data', 'g-react-dasar'])
  })
})
