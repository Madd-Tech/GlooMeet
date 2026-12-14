import { describe, expect, it, vi } from 'vitest'
import {
  dayKey,
  formatDurasi,
  formatJam,
  formatRelatif,
  formatRentangSesi,
  formatTanggal,
  toDate,
} from './date'

/** Instan pada jam dinding WIB (UTC+7), mis. wib('2026-12-17T19:00'). */
const wib = (local: string) => new Date(`${local}:00+07:00`)

/** Timestamp Firestore palsu: yang dipakai date.ts hanya toDate(). */
const stamp = (d: Date) => ({ toDate: () => d }) as unknown as Parameters<typeof toDate>[0]

describe('toDate', () => {
  it('meneruskan Date apa adanya', () => {
    const d = wib('2026-12-17T19:00')
    expect(toDate(d)).toBe(d)
  })

  it('menerima epoch milidetik', () => {
    const d = wib('2026-12-17T19:00')
    expect(toDate(d.getTime()).getTime()).toBe(d.getTime())
  })

  it('memanggil toDate() milik Timestamp Firestore', () => {
    const d = wib('2026-12-17T19:00')
    expect(toDate(stamp(d))).toBe(d)
  })
})

describe('formatTanggal', () => {
  it('"Kam, 17 Des 2026", dan tanpa tahun bila diminta', () => {
    const d = wib('2026-12-17T19:00')
    expect(formatTanggal(d)).toBe('Kam, 17 Des 2026')
    expect(formatTanggal(d, { tahun: false })).toBe('Kam, 17 Des')
    expect(formatTanggal(d, { tahun: true })).toBe('Kam, 17 Des 2026')
  })

  it('memakai hari WIB, bukan UTC', () => {
    // 2026-12-17T20:00Z masih 17 Des di UTC, tapi sudah 18 Des di WIB.
    expect(formatTanggal(new Date('2026-12-17T20:00:00Z'))).toBe('Jum, 18 Des 2026')
  })

  it('pergantian tahun mengikuti WIB', () => {
    // 2026-12-31T18:00Z = 1 Jan 2027 pukul 01.00 WIB.
    expect(formatTanggal(new Date('2026-12-31T18:00:00Z'))).toBe('Jum, 1 Jan 2027')
  })

  it('menerima Timestamp dan epoch, hasilnya sama', () => {
    const d = wib('2026-12-17T19:00')
    expect(formatTanggal(stamp(d))).toBe('Kam, 17 Des 2026')
    expect(formatTanggal(d.getTime())).toBe('Kam, 17 Des 2026')
  })
})

describe('formatJam', () => {
  it('24 jam dengan pemisah titik', () => {
    expect(formatJam(wib('2026-12-17T19:00'))).toBe('19.00')
    expect(formatJam(wib('2026-12-17T23:30'))).toBe('23.30')
  })

  it('tengah malam WIB jadi 00.xx, bukan 24.xx', () => {
    expect(formatJam(wib('2026-12-18T00:30'))).toBe('00.30')
  })

  it('jam dihitung di WIB, bukan zona perangkat', () => {
    expect(formatJam(new Date('2026-12-17T12:00:00Z'))).toBe('19.00')
  })
})

describe('formatRentangSesi', () => {
  it('"Kam, 17 Des · 19.00–20.30" untuk sesi 90 menit', () => {
    expect(formatRentangSesi(wib('2026-12-17T19:00'), 90)).toBe('Kam, 17 Des · 19.00–20.30')
  })

  it('tanggal yang ditampilkan tanggal mulai, walau sesi melewati tengah malam', () => {
    expect(formatRentangSesi(wib('2026-12-17T23:30'), 60)).toBe('Kam, 17 Des · 23.30–00.30')
  })

  it('durasi 0 menit: jam mulai dan selesai sama', () => {
    expect(formatRentangSesi(wib('2026-12-17T19:00'), 0)).toBe('Kam, 17 Des · 19.00–19.00')
  })
})

describe('formatDurasi', () => {
  it('menit saja di bawah satu jam', () => {
    expect(formatDurasi(45)).toBe('45 menit')
    expect(formatDurasi(1)).toBe('1 menit')
  })

  it('jam bulat tanpa menit', () => {
    expect(formatDurasi(60)).toBe('1 jam')
    expect(formatDurasi(120)).toBe('2 jam')
  })

  it('jam dan menit', () => {
    expect(formatDurasi(90)).toBe('1 jam 30 menit')
    expect(formatDurasi(125)).toBe('2 jam 5 menit')
  })

  it('nol dan nilai negatif jadi "0 menit"', () => {
    expect(formatDurasi(0)).toBe('0 menit')
    expect(formatDurasi(-30)).toBe('0 menit')
  })

  it('pecahan dibulatkan', () => {
    expect(formatDurasi(89.6)).toBe('1 jam 30 menit')
    expect(formatDurasi(44.4)).toBe('44 menit')
  })
})

describe('dayKey', () => {
  it('format YYYY-MM-DD', () => {
    expect(dayKey(wib('2026-12-17T19:00'))).toBe('2026-12-17')
  })

  it('berganti pada tengah malam WIB, bukan tengah malam UTC', () => {
    expect(dayKey(new Date('2026-12-17T16:30:00Z'))).toBe('2026-12-17') // 23.30 WIB
    expect(dayKey(new Date('2026-12-17T17:30:00Z'))).toBe('2026-12-18') // 00.30 WIB
  })

  it('bulan dan tanggal satu digit tetap dua digit', () => {
    expect(dayKey(wib('2026-01-05T08:00'))).toBe('2026-01-05')
  })
})

describe('formatRelatif', () => {
  const now = wib('2026-12-17T19:00')

  it('"baru saja" untuk selisih yang membulat ke 0 menit', () => {
    expect(formatRelatif(now, now)).toBe('baru saja')
    expect(formatRelatif(new Date(now.getTime() - 20_000), now)).toBe('baru saja')
    // Selisih dibulatkan ke menit terdekat: 30 detik sudah terbaca 1 menit.
    expect(formatRelatif(new Date(now.getTime() - 30_000), now)).toBe('1 menit lalu')
  })

  it('menit dan jam di hari yang sama', () => {
    expect(formatRelatif(wib('2026-12-17T18:55'), now)).toBe('5 menit lalu')
    expect(formatRelatif(wib('2026-12-17T16:00'), now)).toBe('3 jam lalu')
  })

  it('"kemarin" lalu "N hari lalu"', () => {
    expect(formatRelatif(wib('2026-12-16T19:00'), now)).toBe('kemarin')
    expect(formatRelatif(wib('2026-12-13T19:00'), now)).toBe('4 hari lalu')
  })

  it('hitungan hari memakai batas hari WIB, bukan selisih 24 jam', () => {
    // 2 jam sebelumnya, tapi sudah beda hari WIB → "kemarin", bukan "2 jam lalu".
    expect(formatRelatif(wib('2026-12-16T23:00'), wib('2026-12-17T01:00'))).toBe('kemarin')
  })

  it('hitungan menit menang atas pergantian hari', () => {
    // 20 menit lalu, tapi menyeberang tengah malam WIB.
    expect(formatRelatif(wib('2026-12-17T23:50'), wib('2026-12-18T00:10'))).toBe('20 menit lalu')
  })

  it('tujuh hari atau lebih: tanggal, dengan tahun hanya bila berbeda', () => {
    expect(formatRelatif(wib('2026-12-07T19:00'), now)).toBe('7 Des')
    expect(formatRelatif(wib('2025-12-17T19:00'), now)).toBe('17 Des 2025')
  })

  it('masa depan: menit, jam, lalu "besok"', () => {
    expect(formatRelatif(wib('2026-12-17T19:05'), now)).toBe('dalam 5 menit')
    expect(formatRelatif(wib('2026-12-17T22:00'), now)).toBe('dalam 3 jam')
    expect(formatRelatif(wib('2026-12-18T19:00'), now)).toBe('besok')
  })

  it('masa depan lebih dari sehari: tanggal', () => {
    expect(formatRelatif(wib('2026-12-20T19:00'), now)).toBe('20 Des')
  })

  it('menerima Timestamp dan epoch untuk nilai maupun now', () => {
    expect(formatRelatif(stamp(wib('2026-12-17T18:55')), stamp(now))).toBe('5 menit lalu')
    expect(formatRelatif(wib('2026-12-17T18:55').getTime(), now.getTime())).toBe('5 menit lalu')
  })

  it('tanpa argumen now, memakai waktu sekarang', () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(now)
      expect(formatRelatif(wib('2026-12-17T18:55'))).toBe('5 menit lalu')
    } finally {
      vi.useRealTimers()
    }
  })
})
