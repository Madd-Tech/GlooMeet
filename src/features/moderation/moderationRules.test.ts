import { describe, expect, it } from 'vitest'
import type { Sanction } from '../../types'
import {
  cleanReportNote,
  contextWindow,
  nextReportQuota,
  REPORT_DAILY_LIMIT,
  reportPriority,
  reportsLeftToday,
  sanctionLimits,
  sanctionUntil,
  snapshotOf,
  sortReportQueue,
  suggestNextLevel,
} from './moderationRules'

/** Instan pada jam dinding WIB (UTC+7), mis. wib('2026-03-10T00:00'). */
const wib = (local: string) => new Date(`${local}:00+07:00`)
const ts = (d: Date) => ({ toDate: () => d }) as unknown as Sanction['until']

describe('reportPriority', () => {
  it('tinggi bila pelapor akun pelajar', () => {
    expect(reportPriority({ category: 'spam', reporterMode: 'student' })).toBe('high')
  })
  it('tinggi bila terlapor akun pelajar', () => {
    expect(
      reportPriority({ category: 'spam', reporterMode: 'adult', reportedMode: 'student' }),
    ).toBe('high')
  })
  it('tinggi untuk ajakan kontak pribadi ke akun pelajar, walau keduanya dewasa', () => {
    expect(
      reportPriority({
        category: 'student_contact',
        reporterMode: 'adult',
        reportedMode: 'adult',
      }),
    ).toBe('high')
  })
  it('normal bila keduanya dewasa', () => {
    expect(
      reportPriority({ category: 'harassment', reporterMode: 'adult', reportedMode: 'adult' }),
    ).toBe('normal')
    expect(reportPriority({ category: 'other', reporterMode: 'adult' })).toBe('normal')
  })
})

describe('kuota laporan harian', () => {
  const now = wib('2026-03-10T23:59')
  it('belum pernah melapor → 10 tersisa', () => {
    expect(reportsLeftToday(null, now)).toBe(REPORT_DAILY_LIMIT)
  })
  it('menghitung laporan hari ini saja', () => {
    expect(reportsLeftToday({ day: '2026-03-10', count: 9 }, now)).toBe(1)
    expect(reportsLeftToday({ day: '2026-03-10', count: 10 }, now)).toBe(0)
    expect(reportsLeftToday({ day: '2026-03-09', count: 10 }, now)).toBe(10)
  })
  it('berganti tepat pukul 00.00 WIB, walau jam UTC masih tanggal kemarin', () => {
    const quota = { day: '2026-03-10', count: 10 }
    expect(reportsLeftToday(quota, wib('2026-03-10T23:59'))).toBe(0)
    expect(reportsLeftToday(quota, wib('2026-03-11T00:00'))).toBe(10)
  })
  it('nextReportQuota menambah hari ini atau mulai dari 1', () => {
    expect(nextReportQuota({ day: '2026-03-10', count: 3 }, now)).toEqual({
      day: '2026-03-10',
      count: 4,
    })
    expect(nextReportQuota({ day: '2026-03-01', count: 7 }, now)).toEqual({
      day: '2026-03-10',
      count: 1,
    })
  })
})

describe('catatan dan cuplikan', () => {
  it('catatan kosong → undefined, terlalu panjang → null', () => {
    expect(cleanReportNote('   ')).toBeUndefined()
    expect(cleanReportNote(' halo ')).toBe('halo')
    expect(cleanReportNote('a'.repeat(500))).toHaveLength(500)
    expect(cleanReportNote('a'.repeat(501))).toBeNull()
  })
  it('cuplikan dipangkas sampai 1000 karakter', () => {
    expect(snapshotOf('')).toBeUndefined()
    expect(snapshotOf('a'.repeat(2000))).toHaveLength(1000)
  })
})

describe('suggestNextLevel', () => {
  it('belum ada riwayat → peringatan', () => {
    expect(suggestNextLevel(undefined)).toBe('warning')
    expect(suggestNextLevel([])).toBe('warning')
  })
  it('satu di atas tingkat tertinggi yang pernah dijatuhkan', () => {
    expect(suggestNextLevel([{ level: 'warning' }])).toBe('mute_24h')
    expect(suggestNextLevel([{ level: 'warning' }, { level: 'mute_24h' }])).toBe('suspend_7d')
    expect(suggestNextLevel([{ level: 'suspend_7d' }, { level: 'warning' }])).toBe('ban')
  })
  it('blokir permanen tetap blokir permanen', () => {
    expect(suggestNextLevel([{ level: 'ban' }])).toBe('ban')
  })
})

describe('sanctionUntil', () => {
  const now = wib('2026-03-10T12:00')
  it('bisu 24 jam dan suspend 7 hari', () => {
    expect(sanctionUntil('mute_24h', now)).toEqual(wib('2026-03-11T12:00'))
    expect(sanctionUntil('suspend_7d', now)).toEqual(wib('2026-03-17T12:00'))
  })
  it('peringatan dan blokir tanpa batas waktu', () => {
    expect(sanctionUntil('warning', now)).toBeNull()
    expect(sanctionUntil('ban', now)).toBeNull()
  })
})

describe('sanctionLimits', () => {
  const now = wib('2026-03-10T12:00')
  const until = ts(wib('2026-03-11T12:00'))
  it('tanpa sanksi atau peringatan: tidak ada batasan', () => {
    for (const s of [null, { level: 'warning' as const }]) {
      expect(sanctionLimits(s, now)).toEqual({
        level: null,
        until: null,
        sendMessage: true,
        joinGroup: true,
        createGroup: true,
        write: true,
      })
    }
  })
  it('bisu dan suspend memblokir kirim, gabung, dan buat grup', () => {
    for (const level of ['mute_24h', 'suspend_7d'] as const) {
      const limits = sanctionLimits({ level, until }, now)
      expect(limits.level).toBe(level)
      expect(limits.until).toEqual(wib('2026-03-11T12:00'))
      expect(limits.sendMessage).toBe(false)
      expect(limits.joinGroup).toBe(false)
      expect(limits.createGroup).toBe(false)
      expect(limits.write).toBe(true)
    }
  })
  it('bisu berakhir tepat pada until', () => {
    expect(sanctionLimits({ level: 'mute_24h', until }, wib('2026-03-11T12:00')).sendMessage).toBe(
      true,
    )
  })
  it('blokir permanen memblokir semua aksi tulis', () => {
    const limits = sanctionLimits({ level: 'ban' }, now)
    expect(limits).toMatchObject({ level: 'ban', until: null, sendMessage: false, write: false })
  })
})

describe('sortReportQueue', () => {
  const at = (h: number) => wib(`2026-03-10T${String(h).padStart(2, '0')}:00`)
  it('prioritas tinggi dulu, lalu yang terbaru', () => {
    const list = sortReportQueue([
      { id: 'a', priority: 'normal' as const, createdAt: at(12) },
      { id: 'b', priority: 'high' as const, createdAt: at(8) },
      { id: 'c', priority: 'high' as const, createdAt: at(10) },
      { id: 'd', priority: 'normal' as const, createdAt: at(9) },
    ])
    expect(list.map((r) => r.id)).toEqual(['c', 'b', 'a', 'd'])
  })
})

describe('contextWindow', () => {
  const list = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'].map((id) => ({ id }))
  it('2 sebelum, pesan itu, 2 sesudah', () => {
    expect(contextWindow(list, 'm4').map((m) => m.id)).toEqual(['m2', 'm3', 'm4', 'm5', 'm6'])
  })
  it('terpotong di awal dan akhir percakapan', () => {
    expect(contextWindow(list, 'm1').map((m) => m.id)).toEqual(['m1', 'm2', 'm3'])
    expect(contextWindow(list, 'm7').map((m) => m.id)).toEqual(['m5', 'm6', 'm7'])
  })
  it('kosong bila pesan tidak ada', () => {
    expect(contextWindow(list, 'x')).toEqual([])
  })
})
