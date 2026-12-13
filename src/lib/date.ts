import type { Timestamp } from 'firebase/firestore'

/** Semua tanggal ditampilkan dalam zona WIB, apa pun zona perangkat. */
export const TIME_ZONE = 'Asia/Jakarta'
const LOCALE = 'id-ID'

export type DateInput = Timestamp | Date | number

/** Mengubah Timestamp Firestore, Date, atau epoch milidetik menjadi Date. */
export function toDate(value: DateInput): Date {
  if (value instanceof Date) return value
  if (typeof value === 'number') return new Date(value)
  return value.toDate()
}

const partsFmt = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function parts(value: DateInput) {
  const p: Record<string, string> = {}
  for (const { type, value: v } of partsFmt.formatToParts(toDate(value))) p[type] = v
  // Beberapa engine menulis bulan singkat dengan titik ("Des."). Prototipe tanpa titik.
  return {
    weekday: p.weekday.replace('.', ''),
    day: p.day,
    month: p.month.replace('.', ''),
    year: p.year,
    hour: p.hour,
    minute: p.minute,
  }
}

/** "Rab, 17 Des 2026". Tanpa tahun: formatTanggal(d, { tahun: false }) → "Rab, 17 Des". */
export function formatTanggal(value: DateInput, opts: { tahun?: boolean } = {}): string {
  const p = parts(value)
  const base = `${p.weekday}, ${p.day} ${p.month}`
  return opts.tahun === false ? base : `${base} ${p.year}`
}

/** "19.00" (24 jam, pemisah titik). */
export function formatJam(value: DateInput): string {
  const p = parts(value)
  return `${p.hour}.${p.minute}`
}

/** "Rab, 17 Des · 19.00–20.30". */
export function formatRentangSesi(start: DateInput, durationMinutes: number): string {
  const s = toDate(start)
  const e = new Date(s.getTime() + durationMinutes * 60_000)
  return `${formatTanggal(s, { tahun: false })} · ${formatJam(s)}–${formatJam(e)}`
}

/** 90 → "1 jam 30 menit", 60 → "1 jam", 45 → "45 menit". */
export function formatDurasi(minutes: number): string {
  const total = Math.max(0, Math.round(minutes))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} menit`
  if (m === 0) return `${h} jam`
  return `${h} jam ${m} menit`
}

const dayKeyFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Kunci hari 'YYYY-MM-DD' menurut WIB. Dipakai juga untuk Affinity.lastPointDate. */
export function dayKey(value: DateInput): string {
  return dayKeyFmt.format(toDate(value))
}

function dayDiff(a: DateInput, b: DateInput): number {
  const toUtc = (k: string) => {
    const [y, mo, d] = k.split('-').map(Number)
    return Date.UTC(y, mo - 1, d)
  }
  return Math.round((toUtc(dayKey(a)) - toUtc(dayKey(b))) / 86_400_000)
}

/**
 * Waktu relatif terhadap `now`:
 * "baru saja", "5 menit lalu", "3 jam lalu", "kemarin", "4 hari lalu", lalu "17 Des"
 * (atau "17 Des 2025" bila beda tahun). Waktu mendatang: "dalam 5 menit", "besok".
 */
export function formatRelatif(value: DateInput, now: DateInput = Date.now()): string {
  const d = toDate(value)
  const n = toDate(now)
  const diffMin = Math.round((n.getTime() - d.getTime()) / 60_000)
  const days = dayDiff(n, d)

  if (diffMin >= 0) {
    if (diffMin < 1) return 'baru saja'
    if (diffMin < 60) return `${diffMin} menit lalu`
    if (days === 0) return `${Math.floor(diffMin / 60)} jam lalu`
    if (days === 1) return 'kemarin'
    if (days < 7) return `${days} hari lalu`
  } else {
    const ahead = -diffMin
    if (ahead < 60) return `dalam ${ahead} menit`
    if (days === 0) return `dalam ${Math.floor(ahead / 60)} jam`
    if (days === -1) return 'besok'
  }

  const p = parts(d)
  return p.year === parts(n).year ? `${p.day} ${p.month}` : `${p.day} ${p.month} ${p.year}`
}
