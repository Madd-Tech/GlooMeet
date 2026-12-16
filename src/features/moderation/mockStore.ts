import { Timestamp } from 'firebase/firestore'
import type { ReportQuota, Sanction } from '../../types'
import type { MockModerationSource } from '../groups/mockService'
import type { BlockDoc, ReportDoc } from './types'

/**
 * Store dummy moderasi (VITE_USE_MOCK_DATA=true). Disimpan di localStorage supaya
 * sanksi dan laporan tetap ada setelah server dev dijalankan ulang untuk berganti
 * akun contoh (`VITE_MOCK_USER=adult|student`). Hapus kunci `gm.mock.moderation.v1`
 * untuk kembali ke data awal.
 *
 * Moderator dummy: Rizky (akun dewasa). Nabila (pelajar) bukan moderator.
 */

export interface MockModerationState {
  reports: ReportDoc[]
  blocks: BlockDoc[]
  /** uid → sanksi. */
  sanctions: Record<string, Sanction>
  moderators: string[]
  /** uid → kuota laporan hari ini. */
  quotas: Record<string, ReportQuota>
}

export const MOCK_MODERATION_KEY = 'gm.mock.moderation.v1'
// Sama dengan uid di features/auth/mockUsers.ts dan groups/mockData.ts.
const RIZKY = 'mock-adult-rizky'
const NABILA = 'mock-student-nabila'

const ago = (now: number, minutes: number) => Timestamp.fromMillis(now - minutes * 60_000)

/** Laporan contoh. Isi pesan disalin dari groups/mockData.ts. */
export function createMockModerationState(now: number = Date.now()): MockModerationState {
  const reports: ReportDoc[] = [
    {
      id: 'r-contoh-1',
      reporterId: 'u-tegar',
      reporterMode: 'student',
      target: { kind: 'groupMessage', groupId: 'g-utbk-saintek', messageId: 'g-utbk-saintek-m04' },
      reportedUid: 'u-dimas',
      reportedMode: 'adult',
      category: 'student_contact',
      evidence: {
        groupId: 'g-utbk-saintek',
        messageId: 'g-utbk-saintek-m04',
        snapshotText: 'Nanti kita mulai dari situ. Coba cari selisih tingkat duanya dulu.',
        targetName: 'Dimas Saputra',
        sentAt: ago(now, 168),
        note: 'Setelah pesan ini dia minta nomor WA lewat chat pribadi. (Data contoh)',
      },
      priority: 'high',
      status: 'open',
      createdAt: ago(now, 14),
    },
    {
      id: 'r-contoh-2',
      reporterId: 'u-rani',
      reporterMode: 'student',
      target: { kind: 'groupMessage', groupId: 'g-utbk-saintek', messageId: 'g-utbk-saintek-m06' },
      reportedUid: NABILA,
      reportedMode: 'student',
      category: 'spam',
      evidence: {
        groupId: 'g-utbk-saintek',
        messageId: 'g-utbk-saintek-m06',
        snapshotText: 'Aku ikut! Boleh share link Meet-nya di sini?',
        targetName: 'Nabila Putri',
        sentAt: ago(now, 120),
        note: 'Contoh laporan untuk mencoba sanksi bisu ke akun pelajar dummy.',
      },
      priority: 'high',
      status: 'open',
      createdAt: ago(now, 60),
    },
    {
      id: 'r-contoh-3',
      reporterId: 'u-bima',
      reporterMode: 'adult',
      target: { kind: 'groupMessage', groupId: 'g-basis-data', messageId: 'g-basis-data-m07' },
      reportedUid: 'u-fajar',
      reportedMode: 'adult',
      category: 'spam',
      evidence: {
        groupId: 'g-basis-data',
        messageId: 'g-basis-data-m07',
        snapshotText: 'Ada yang sudah coba query JOIN tiga tabel di tugas 2?',
        targetName: 'Fajar Nugroho',
        sentAt: ago(now, 200),
      },
      priority: 'normal',
      status: 'open',
      createdAt: ago(now, 180),
    },
    {
      id: 'r-contoh-4',
      reporterId: 'u-citra',
      reporterMode: 'adult',
      target: { kind: 'group', groupId: 'g-ielts' },
      category: 'other',
      evidence: { groupId: 'g-ielts', targetName: 'IELTS Speaking Club' },
      priority: 'normal',
      status: 'dismissed',
      reviewerId: RIZKY,
      decision: {
        action: 'dismiss',
        reason: 'Tidak ada pelanggaran di deskripsi grup.',
        moderatorId: RIZKY,
        decidedAt: ago(now, 1300),
      },
      actions: [
        {
          action: 'dismiss',
          reason: 'Tidak ada pelanggaran di deskripsi grup.',
          moderatorId: RIZKY,
          decidedAt: ago(now, 1300),
        },
      ],
      createdAt: ago(now, 1500),
    },
  ]
  return { reports, blocks: [], sanctions: {}, moderators: [RIZKY], quotas: {} }
}

function encode(state: MockModerationState): string {
  return JSON.stringify(state, function (key, value) {
    const original = (this as Record<string, unknown>)[key]
    return original instanceof Timestamp ? { __ts: original.toMillis() } : value
  })
}

function decode(raw: string): MockModerationState {
  return JSON.parse(raw, (_key, value) =>
    value && typeof value === 'object' && typeof value.__ts === 'number'
      ? Timestamp.fromMillis(value.__ts)
      : value,
  )
}

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export interface MockModerationStore extends MockModerationSource {
  read(): MockModerationState
  /** Ganti state (salinan baru) lalu simpan dan beri tahu listener. */
  update(fn: (state: MockModerationState) => MockModerationState): void
}

export function createMockModerationStore(
  options: { persist?: boolean; initial?: MockModerationState } = {},
): MockModerationStore {
  const persist = options.persist ?? true
  const listeners = new Set<() => void>()
  let state = options.initial ?? load()

  function load(): MockModerationState {
    const raw = persist ? storage()?.getItem(MOCK_MODERATION_KEY) : null
    if (raw) {
      try {
        return decode(raw)
      } catch {
        // Data lama rusak: mulai dari data contoh.
      }
    }
    return createMockModerationState()
  }

  return {
    read: () => state,
    update(fn) {
      state = fn(state)
      if (persist) storage()?.setItem(MOCK_MODERATION_KEY, encode(state))
      for (const listener of [...listeners]) listener()
    },
    sanctionOf: (uid) => state.sanctions[uid] ?? null,
    isModerator: (uid) => state.moderators.includes(uid),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

let shared: MockModerationStore | null = null

/**
 * Satu-satunya store dummy, dipakai service moderasi dan service grup dummy.
 * Dibuat saat pertama dipanggil, supaya tidak ikut berjalan di build produksi.
 */
export function getMockModerationStore(): MockModerationStore {
  return (shared ??= createMockModerationStore())
}
