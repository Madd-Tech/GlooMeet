import { dayKey, toDate, type DateInput } from '../../lib/date'
import type {
  AccountMode,
  ReportCategory,
  ReportPriority,
  ReportQuota,
  ReportStatus,
  Sanction,
  SanctionEntry,
  SanctionLevel,
} from '../../types'
import { activeSanction } from '../groups/groupRules'

/**
 * Aturan moderasi. Semua fungsi murni (tanpa Firestore), dipakai bersama oleh service,
 * hook, halaman, dan unit test. Rules Firestore menegakkan hal yang sama (Prompt 2.7).
 */

/** Maksimal laporan per user per hari kalender WIB. */
export const REPORT_DAILY_LIMIT = 10
/** Panjang maksimal catatan pelapor. */
export const REPORT_NOTE_MAX = 500
/** Panjang maksimal cuplikan pesan yang disimpan sebagai bukti. */
export const SNAPSHOT_MAX = 1000
/** Panjang maksimal alasan/catatan moderator. */
export const DECISION_REASON_MAX = 500
/** Jumlah pesan di sekitar pesan yang dilaporkan: 2 sebelum + pesan itu + 2 sesudah. */
export const CONTEXT_BEFORE = 2
export const CONTEXT_AFTER = 2

export const REPORT_CATEGORIES: readonly ReportCategory[] = [
  'spam',
  'harassment',
  'inappropriate',
  'personal_data',
  'scam',
  'student_contact',
  'other',
]

/**
 * Prioritas laporan: 'high' bila pelapor atau terlapor akun pelajar, atau kategorinya
 * ajakan kontak pribadi ke akun pelajar. Selain itu 'normal'.
 */
export function reportPriority(input: {
  category: ReportCategory
  reporterMode: AccountMode
  reportedMode?: AccountMode
}): ReportPriority {
  if (input.category === 'student_contact') return 'high'
  if (input.reporterMode === 'student' || input.reportedMode === 'student') return 'high'
  return 'normal'
}

function countToday(quota: ReportQuota | null | undefined, now: DateInput): number {
  return quota && quota.day === dayKey(now) ? quota.count : 0
}

/** Sisa laporan hari ini (0–10). Berganti tepat pukul 00.00 WIB. */
export function reportsLeftToday(
  quota: ReportQuota | null | undefined,
  now: DateInput = Date.now(),
): number {
  return Math.max(0, REPORT_DAILY_LIMIT - countToday(quota, now))
}

/** Kuota setelah mengirim satu laporan pada `now`. */
export function nextReportQuota(
  quota: ReportQuota | null | undefined,
  now: DateInput = Date.now(),
): ReportQuota {
  return { day: dayKey(now), count: countToday(quota, now) + 1 }
}

/** Catatan pelapor yang sudah dirapikan, `undefined` bila kosong, atau `null` bila terlalu panjang. */
export function cleanReportNote(note: string | undefined): string | undefined | null {
  const text = (note ?? '').trim()
  if (!text) return undefined
  return text.length > REPORT_NOTE_MAX ? null : text
}

/** Cuplikan teks untuk bukti: dipangkas spasi dan maks. 1000 karakter. */
export function snapshotOf(text: string | undefined): string | undefined {
  const clean = (text ?? '').trim()
  if (!clean) return undefined
  return clean.length > SNAPSHOT_MAX ? clean.slice(0, SNAPSHOT_MAX - 1) + '…' : clean
}

// Sanksi

export const SANCTION_LEVELS: readonly SanctionLevel[] = ['warning', 'mute_24h', 'suspend_7d', 'ban']

const HOUR = 3_600_000
const DURATION_MS: Partial<Record<SanctionLevel, number>> = {
  mute_24h: 24 * HOUR,
  suspend_7d: 7 * 24 * HOUR,
}

/** Akhir sanksi berwaktu (bisu 24 jam, suspend 7 hari), atau `null` untuk peringatan dan blokir. */
export function sanctionUntil(level: SanctionLevel, now: DateInput = Date.now()): Date | null {
  const ms = DURATION_MS[level]
  return ms ? new Date(toDate(now).getTime() + ms) : null
}

/**
 * Tingkat yang disarankan dari riwayat: satu di atas tingkat tertinggi yang pernah
 * dijatuhkan. Belum pernah → Peringatan; sudah diblokir → tetap Blokir permanen.
 */
export function suggestNextLevel(
  history: readonly Pick<SanctionEntry, 'level'>[] | null | undefined,
): SanctionLevel {
  let highest = -1
  for (const entry of history ?? []) {
    highest = Math.max(highest, SANCTION_LEVELS.indexOf(entry.level))
  }
  return SANCTION_LEVELS[Math.min(highest + 1, SANCTION_LEVELS.length - 1)]
}

/** Apa yang masih boleh dilakukan user yang (mungkin) sedang disanksi. true = boleh. */
export interface SanctionLimits {
  /** Sanksi yang sedang membatasi, atau `null`. Peringatan tidak membatasi. */
  level: Exclude<SanctionLevel, 'warning'> | null
  /** Akhir sanksi aktif (bisu/suspend). */
  until: Date | null
  sendMessage: boolean
  joinGroup: boolean
  createGroup: boolean
  /** Semua aksi tulis lain (melapor, mengubah pengaturan, membuat sesi, ...). */
  write: boolean
}

/**
 * Batasan dari sanksi pada `now`:
 * - Bisu 24 jam dan suspend 7 hari: tidak bisa kirim pesan, bergabung, atau membuat grup.
 * - Blokir permanen: semua aksi tulis diblokir.
 * - Peringatan atau sanksi yang sudah berakhir: tidak ada batasan.
 */
export function sanctionLimits(
  sanction: Pick<Sanction, 'level' | 'until'> | null | undefined,
  now: DateInput = Date.now(),
): SanctionLimits {
  const level = activeSanction(sanction, now)
  const restricted = level !== null
  return {
    level,
    until: level && level !== 'ban' && sanction?.until ? toDate(sanction.until) : null,
    sendMessage: !restricted,
    joinGroup: !restricted,
    createGroup: !restricted,
    write: level !== 'ban',
  }
}

// Antrean moderator

export type QueueFilter = 'new' | 'review' | 'done'

/** Filter antrean: Baru, Ditinjau, Selesai. */
export const QUEUE_STATUSES: Record<QueueFilter, ReportStatus[]> = {
  new: ['open'],
  review: ['in_review'],
  done: ['resolved', 'dismissed'],
}

const PRIORITY_RANK: Record<ReportPriority, number> = { high: 0, normal: 1, low: 2 }

/** Urut prioritas (tinggi dulu), lalu waktu laporan terbaru. */
export function sortReportQueue<
  T extends { priority: ReportPriority; createdAt: DateInput; id: string },
>(reports: readonly T[]): T[] {
  return [...reports].sort(
    (a, b) =>
      PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
      toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime() ||
      a.id.localeCompare(b.id),
  )
}

/** Laporan dianggap selesai (tidak bisa diberi keputusan lagi). */
export function isClosedReport(status: ReportStatus): boolean {
  return status === 'resolved' || status === 'dismissed'
}

/**
 * Potongan konteks di sekitar pesan yang dilaporkan dari daftar pesan yang sudah urut:
 * maks. 2 pesan sebelum, pesan itu, dan 2 sesudah. Kosong bila pesannya tidak ada.
 */
export function contextWindow<T extends { id: string }>(
  sorted: readonly T[],
  messageId: string,
  before = CONTEXT_BEFORE,
  after = CONTEXT_AFTER,
): T[] {
  const index = sorted.findIndex((m) => m.id === messageId)
  if (index < 0) return []
  return sorted.slice(Math.max(0, index - before), index + after + 1)
}
