import { describe, expect, it } from 'vitest'
import type { AccountMode, Group, GroupVisibility, Sanction } from '../../types'
import {
  activeSanction,
  canChangeRole,
  canCreateGroupToday,
  canCreateStudentOnlyGroup,
  canEditSettings,
  canJoinGroup,
  canManageMembers,
  canRemoveMember,
  canSeeGroup,
  canSendMessage,
  canTransferOwnership,
  createGroupBlock,
  groupViewer,
  isValidCapacity,
  nextQuota,
  pickSimilarGroups,
  type GroupViewer,
} from './groupRules'

/** Instan pada jam dinding WIB (UTC+7), mis. wib('2026-03-10T00:00'). */
const wib = (local: string) => new Date(`${local}:00+07:00`)
/** Timestamp tiruan: cukup punya toDate() untuk lib/date. */
const ts = (d: Date) => ({ toDate: () => d }) as unknown as Sanction['until']

const viewer = (mode: AccountMode): GroupViewer => ({
  profile: { accountMode: mode, onboardingCompleted: true },
  limited: false,
})
const adult = viewer('adult')
const student = viewer('student')
const limited: GroupViewer = { profile: null, limited: true }
const noProfile: GroupViewer = { profile: null, limited: false }
const unfinished: GroupViewer = {
  profile: { accountMode: 'student', onboardingCompleted: false },
  limited: false,
}

const group = (
  visibility: GroupVisibility,
  studentOnly = false,
  capacity = 10,
): Pick<Group, 'visibility' | 'studentOnly' | 'capacity'> => ({ visibility, studentOnly, capacity })

describe('groupViewer', () => {
  it('mode terbatas dari status unverified', () => {
    expect(groupViewer('unverified', null)).toEqual({ profile: null, limited: true })
    expect(groupViewer('ready', adult.profile)).toEqual(adult)
    expect(groupViewer('signedOut', undefined).profile).toBeNull()
  })
})

describe('canSeeGroup', () => {
  it('grup biasa terlihat semua akun berprofil, publik maupun privat', () => {
    for (const v of [adult, student]) {
      expect(canSeeGroup(v, group('public'))).toBe(true)
      expect(canSeeGroup(v, group('private'))).toBe(true)
    }
  })

  it('grup khusus pelajar hanya untuk pelajar dengan profil lengkap', () => {
    const g = group('public', true)
    expect(canSeeGroup(student, g)).toBe(true)
    expect(canSeeGroup(adult, g)).toBe(false)
    expect(canSeeGroup(noProfile, g)).toBe(false)
    expect(canSeeGroup(unfinished, g)).toBe(false)
  })

  it('mode terbatas hanya melihat grup publik yang bukan khusus pelajar', () => {
    expect(canSeeGroup(limited, group('public'))).toBe(true)
    expect(canSeeGroup(limited, group('private'))).toBe(false)
    expect(canSeeGroup(limited, group('public', true))).toBe(false)
    // Mode terbatas menang walau profil pelajar sudah ada.
    expect(canSeeGroup({ ...student, limited: true }, group('public', true))).toBe(false)
  })
})

describe('activeSanction', () => {
  const now = wib('2026-03-10T12:00')

  it('null bila tidak ada sanksi atau hanya peringatan', () => {
    expect(activeSanction(null, now)).toBeNull()
    expect(activeSanction({ level: 'warning' }, now)).toBeNull()
  })

  it('blokir permanen selalu aktif', () => {
    expect(activeSanction({ level: 'ban' }, now)).toBe('ban')
  })

  it('sanksi berwaktu aktif sebelum until, berakhir tepat pada until', () => {
    const until = ts(now)
    expect(activeSanction({ level: 'mute_24h', until }, now.getTime() - 1)).toBe('mute_24h')
    expect(activeSanction({ level: 'mute_24h', until }, now)).toBeNull()
    expect(activeSanction({ level: 'suspend_7d', until }, now.getTime() - 1)).toBe('suspend_7d')
    expect(activeSanction({ level: 'suspend_7d', until }, now.getTime() + 1)).toBeNull()
  })
})

describe('canJoinGroup', () => {
  const base = { isBanned: false, memberCount: 3 }

  it('ok untuk grup publik dan privat yang masih ada tempat', () => {
    expect(canJoinGroup(adult, group('public'), base)).toBe('ok')
    expect(canJoinGroup(student, group('private'), base)).toBe('ok')
  })

  it('already_member didahulukan', () => {
    expect(canJoinGroup(adult, group('public'), { ...base, isMember: true, isBanned: true })).toBe(
      'already_member',
    )
  })

  it('mode terbatas atau tanpa profil', () => {
    expect(canJoinGroup(limited, group('public'), base)).toBe('limited_mode')
    expect(canJoinGroup(noProfile, group('public'), base)).toBe('limited_mode')
    expect(canJoinGroup(unfinished, group('public'), base)).toBe('limited_mode')
  })

  it('bisu, suspend, dan blokir platform menghalangi; peringatan tidak', () => {
    const now = wib('2026-03-10T12:00')
    const until = ts(wib('2026-03-11T12:00'))
    expect(
      canJoinGroup(adult, group('public'), {
        ...base,
        now,
        sanction: { level: 'suspend_7d', until },
      }),
    ).toBe('sanctioned')
    expect(canJoinGroup(adult, group('public'), { ...base, now, sanction: { level: 'ban' } })).toBe(
      'sanctioned',
    )
    expect(
      canJoinGroup(adult, group('public'), {
        ...base,
        now,
        sanction: { level: 'mute_24h', until },
      }),
    ).toBe('sanctioned')
    expect(
      canJoinGroup(adult, group('public'), {
        ...base,
        now,
        sanction: { level: 'warning' },
      }),
    ).toBe('ok')
  })

  it('suspend yang baru saja berakhir tidak menghalangi', () => {
    const now = wib('2026-03-10T12:00')
    expect(
      canJoinGroup(adult, group('public'), {
        ...base,
        now,
        sanction: { level: 'suspend_7d', until: ts(now) },
      }),
    ).toBe('ok')
  })

  it('dikeluarkan dari grup', () => {
    expect(canJoinGroup(adult, group('public'), { ...base, isBanned: true })).toBe('banned')
  })

  it('khusus pelajar menolak akun dewasa', () => {
    expect(canJoinGroup(adult, group('public', true), base)).toBe('student_only')
    expect(canJoinGroup(student, group('public', true), base)).toBe('ok')
  })

  it('penuh tepat saat memberCount mencapai kapasitas', () => {
    expect(canJoinGroup(adult, group('public', false, 2), { ...base, memberCount: 1 })).toBe('ok')
    expect(canJoinGroup(adult, group('public', false, 2), { ...base, memberCount: 2 })).toBe('full')
    expect(canJoinGroup(adult, group('public', false, 100), { ...base, memberCount: 99 })).toBe(
      'ok',
    )
    expect(canJoinGroup(adult, group('public', false, 100), { ...base, memberCount: 100 })).toBe(
      'full',
    )
  })
})

describe('canCreateStudentOnlyGroup', () => {
  it('hanya akun pelajar dengan profil lengkap', () => {
    expect(canCreateStudentOnlyGroup(student)).toBe(true)
    expect(canCreateStudentOnlyGroup(adult)).toBe(false)
    expect(canCreateStudentOnlyGroup(limited)).toBe(false)
    expect(canCreateStudentOnlyGroup(unfinished)).toBe(false)
  })
})

describe('peran', () => {
  it('kelola anggota dan pengaturan: pemilik dan admin', () => {
    for (const fn of [canManageMembers, canEditSettings]) {
      expect(fn('owner')).toBe(true)
      expect(fn('admin')).toBe(true)
      expect(fn('member')).toBe(false)
      expect(fn(null)).toBe(false)
    }
  })

  it('ubah peran hanya oleh pemilik, bukan terhadap pemilik', () => {
    expect(canChangeRole('owner', 'member')).toBe(true)
    expect(canChangeRole('owner', 'admin')).toBe(true)
    expect(canChangeRole('owner', 'owner')).toBe(false)
    expect(canChangeRole('admin', 'member')).toBe(false)
    expect(canChangeRole('member', 'member')).toBe(false)
  })

  it('keluarkan anggota: pemilik semua kecuali pemilik, admin hanya anggota biasa', () => {
    expect(canRemoveMember('owner', 'admin')).toBe(true)
    expect(canRemoveMember('owner', 'member')).toBe(true)
    expect(canRemoveMember('owner', 'owner')).toBe(false)
    expect(canRemoveMember('admin', 'member')).toBe(true)
    expect(canRemoveMember('admin', 'admin')).toBe(false)
    expect(canRemoveMember('admin', 'owner')).toBe(false)
    expect(canRemoveMember('member', 'member')).toBe(false)
    expect(canRemoveMember(undefined, 'member')).toBe(false)
  })

  it('pindah kepemilikan hanya oleh pemilik', () => {
    expect(canTransferOwnership('owner')).toBe(true)
    expect(canTransferOwnership('admin')).toBe(false)
  })
})

describe('isValidCapacity', () => {
  it('batas 2 dan 100', () => {
    expect(isValidCapacity(1)).toBe(false)
    expect(isValidCapacity(2)).toBe(true)
    expect(isValidCapacity(100)).toBe(true)
    expect(isValidCapacity(101)).toBe(false)
  })

  it('bilangan bulat saja', () => {
    expect(isValidCapacity(2.5)).toBe(false)
    expect(isValidCapacity(Number.NaN)).toBe(false)
  })

  it('tidak di bawah jumlah anggota', () => {
    expect(isValidCapacity(10, 10)).toBe(true)
    expect(isValidCapacity(9, 10)).toBe(false)
  })
})

describe('kuota buat grup', () => {
  it('maksimal 3 per hari', () => {
    const now = wib('2026-03-10T15:00')
    expect(canCreateGroupToday(null, now)).toBe(true)
    expect(canCreateGroupToday({ day: '2026-03-10', count: 2 }, now)).toBe(true)
    expect(canCreateGroupToday({ day: '2026-03-10', count: 3 }, now)).toBe(false)
  })

  it('berganti hari tepat pukul 00.00 WIB', () => {
    const full = { day: '2026-03-10', count: 3 }
    expect(canCreateGroupToday(full, wib('2026-03-10T23:59'))).toBe(false)
    expect(canCreateGroupToday(full, wib('2026-03-11T00:00'))).toBe(true)
    // 23.30 UTC tanggal 10 = 06.30 WIB tanggal 11: sudah hari baru.
    expect(canCreateGroupToday(full, new Date('2026-03-10T23:30:00Z'))).toBe(true)
    // 16.59 UTC tanggal 10 = 23.59 WIB tanggal 10: masih hari yang sama.
    expect(canCreateGroupToday(full, new Date('2026-03-10T16:59:00Z'))).toBe(false)
  })

  it('nextQuota menambah hari ini atau mulai dari 1 di hari baru', () => {
    expect(nextQuota(null, wib('2026-03-10T08:00'))).toEqual({ day: '2026-03-10', count: 1 })
    expect(nextQuota({ day: '2026-03-10', count: 2 }, wib('2026-03-10T08:00'))).toEqual({
      day: '2026-03-10',
      count: 3,
    })
    expect(nextQuota({ day: '2026-03-10', count: 3 }, wib('2026-03-11T00:00'))).toEqual({
      day: '2026-03-11',
      count: 1,
    })
  })
})

describe('canSendMessage', () => {
  const now = wib('2026-03-10T12:00')
  const member = { role: 'member' as const }

  it('hanya anggota', () => {
    expect(canSendMessage(member, null, now)).toBe(true)
    expect(canSendMessage(null, null, now)).toBe(false)
  })

  it('peringatan tidak menghalangi', () => {
    expect(canSendMessage(member, { level: 'warning' }, now)).toBe(true)
  })

  it('bisu, suspend, dan blokir menghalangi selama berlaku', () => {
    const until = ts(wib('2026-03-11T12:00'))
    expect(canSendMessage(member, { level: 'mute_24h', until }, now)).toBe(false)
    expect(canSendMessage(member, { level: 'suspend_7d', until }, now)).toBe(false)
    expect(canSendMessage(member, { level: 'ban' }, now)).toBe(false)
  })

  it('bisu yang baru saja berakhir', () => {
    expect(canSendMessage(member, { level: 'mute_24h', until: ts(now) }, now)).toBe(true)
  })
})

describe('pickSimilarGroups', () => {
  const at = wib('2026-03-10T12:00')
  const daysAgo = (n: number) =>
    ({
      toDate: () => new Date(at.getTime() - n * 86_400_000),
    }) as unknown as Group['lastActivityAt']
  const g = (id: string, topic: string, targetLevel: Group['targetLevel'], days: number) => ({
    id,
    topic,
    targetLevel,
    lastActivityAt: daysAgo(days),
  })
  const list = [
    g('lama', 'Fisika', 'university', 40),
    g('campuran', 'Fisika', 'mixed', 3),
    g('sma', 'Fisika', 'sma_smk', 1),
    g('kuliah-1', 'Fisika', 'university', 5),
    g('kuliah-2', 'Fisika', 'university', 2),
    g('kuliah-3', 'Fisika', 'university', 10),
    g('kimia', 'Kimia', 'university', 1),
  ]

  it('topik dan jenjang sama, Campuran ikut, urut terbaru, maks. 3', () => {
    expect(pickSimilarGroups(list, 'Fisika', 'university', at).map((x) => x.id)).toEqual([
      'kuliah-2',
      'campuran',
      'kuliah-1',
    ])
  })

  it('grup tanpa aktivitas 30 hari tidak dianggap aktif', () => {
    expect(pickSimilarGroups([list[0]], 'Fisika', 'university', at)).toEqual([])
  })

  it('jenjang Campuran cocok dengan semua jenjang', () => {
    expect(pickSimilarGroups(list, 'Fisika', 'mixed', at)).toHaveLength(3)
  })

  it('topik kosong tidak mencari apa pun', () => {
    expect(pickSimilarGroups(list, '  ', 'university', at)).toEqual([])
  })
})

describe('createGroupBlock', () => {
  const at = wib('2026-03-10T12:00')
  const today = { day: '2026-03-10', count: 3 }

  it('boleh membuat bila profil lengkap, tanpa sanksi, kuota tersisa', () => {
    expect(createGroupBlock(adult, { day: '2026-03-10', count: 2 }, null, at)).toBeNull()
  })

  it('mode terbatas dan belum onboarding ditolak', () => {
    expect(createGroupBlock(limited, null, null, at)).toBe('limited_mode')
    expect(createGroupBlock(noProfile, null, null, at)).toBe('limited_mode')
  })

  it('sanksi aktif apa pun ditolak, peringatan tidak', () => {
    const until = ts(wib('2026-03-11T00:00'))
    expect(createGroupBlock(adult, null, { level: 'mute_24h', until }, at)).toBe('sanctioned')
    expect(createGroupBlock(adult, null, { level: 'warning' }, at)).toBeNull()
  })

  it('3 grup hari ini habis; kuota kemarin tidak dihitung', () => {
    expect(createGroupBlock(student, today, null, at)).toBe('quota_exceeded')
    expect(createGroupBlock(student, { ...today, day: '2026-03-09' }, null, at)).toBeNull()
  })
})
