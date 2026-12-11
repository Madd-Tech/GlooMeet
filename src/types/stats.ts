import type { Timestamp } from 'firebase/firestore'

/** Dokumen `userStats/{uid}`. Hanya ditulis server dari kehadiran yang sah. */
export interface UserStats {
  totalSessions: number
  totalMinutes: number
  /** Jumlah minggu berturut-turut dengan minimal 1 sesi sah. */
  weeklyStreak: number
  /** Maksimal 3 topik, urut dari yang paling sering. */
  topTopics: string[]
  /** Minggu ISO, format 'YYYY-Www', mis. '2026-W51'. */
  lastAttendedWeek?: string
}

/**
 * Dokumen `affinities/{affinityId}`, id = affinityId(uidA, uidB).
 * Ditulis server. Spesial setelah 10 sesi belajar bersama.
 */
export interface Affinity {
  /** Dua uid, terurut naik. */
  userIds: [string, string]
  /** Jumlah sesi sah bersama, maks. 1 poin per hari. */
  points: number
  /** true saat points ≥ 10. */
  isSpecial: boolean
  lastSharedSessionAt: Timestamp
  /** 'YYYY-MM-DD' zona Asia/Jakarta, untuk aturan maks. 1 poin per hari. */
  lastPointDate: string
  /** uid → mau menampilkan lencana afinitas di profilnya. Masing-masing hanya mengubah miliknya. */
  showBadge: Record<string, boolean>
}
