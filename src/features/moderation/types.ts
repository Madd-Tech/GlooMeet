import type { WithId } from '../../lib/firestore/converter'
import type {
  AccountMode,
  Block,
  Report,
  ReportCategory,
  ReportEvidence,
  ReportQuota,
  ReportStatus,
  ReportTarget,
  Sanction,
  SanctionLevel,
} from '../../types'
import type { MessageDoc, OnError, Unsubscribe } from '../groups/types'

export type ReportDoc = WithId<Report>
export type BlockDoc = WithId<Block>

/** User aktif yang melapor atau memblokir. Dibentuk hook dari `useAuth()`. */
export interface ModerationActor {
  uid: string
  /** `null` = belum punya profil lengkap atau mode terbatas. */
  mode: AccountMode | null
}

/** Orang yang diblokir, dengan nama untuk daftar blokir. */
export interface BlockTarget {
  uid: string
  displayName?: string
  photoURL?: string
}

/**
 * Apa yang dilaporkan, disiapkan oleh layar lewat `reportForMessage`, `reportForMember`,
 * atau `reportForGroup` (lihat `reportTargets.ts`).
 */
export interface ReportSubject {
  target: ReportTarget
  /** Nama yang tampil di judul sheet ("Laporkan Dimas"). */
  name: string
  reportedUid?: string
  reportedMode?: AccountMode
  /** Bukti otomatis, tanpa catatan pelapor. */
  evidence: Omit<ReportEvidence, 'note'>
}

export interface NewReport extends ReportSubject {
  category: ReportCategory
  note?: string
}

/** Keputusan moderator dari layar detail laporan. */
export type ModeratorDecision =
  | { action: 'dismiss'; reason: string }
  | { action: 'delete_message'; reason: string }
  | {
      action: 'sanction'
      level: SanctionLevel
      /** Catatan internal moderator. */
      reason: string
    }

/**
 * Kontrak data moderasi. Dua implementasi dengan bentuk yang sama: Firestore
 * (`firestoreService.ts`) dan dummy (`mockService.ts`, VITE_USE_MOCK_DATA=true).
 * Layar memakai hook di folder ini, bukan service langsung.
 *
 * Aksi yang gagal melempar `ModerationError` (lihat `moderationErrors.ts`).
 */
export interface ModerationService {
  // Blok
  watchBlocks(blockerUid: string, next: (blocks: BlockDoc[]) => void, onError?: OnError): Unsubscribe
  block(actor: ModerationActor, target: BlockTarget): Promise<void>
  unblock(actor: ModerationActor, blockedUid: string): Promise<void>

  // Lapor
  watchReportQuota(
    uid: string,
    next: (quota: ReportQuota | null) => void,
    onError?: OnError,
  ): Unsubscribe
  /** Satu transaksi: laporan baru + `reportQuotas/{uid}`. Mengembalikan id laporan. */
  submitReport(actor: ModerationActor, report: NewReport): Promise<string>

  // Sanksi milik sendiri
  watchSanction(uid: string, next: (sanction: Sanction | null) => void, onError?: OnError): Unsubscribe

  // Moderator
  watchIsModerator(uid: string, next: (isModerator: boolean) => void, onError?: OnError): Unsubscribe
  /** Laporan dengan status tertentu, maks. 100 terbaru (urutkan dengan `sortReportQueue`). */
  watchQueue(
    statuses: ReportStatus[],
    next: (reports: ReportDoc[]) => void,
    onError?: OnError,
  ): Unsubscribe
  watchReport(reportId: string, next: (report: ReportDoc | null) => void, onError?: OnError): Unsubscribe
  /** Laporan lain tentang `uid` (untuk "Tentang terlapor"), maks. 50 terbaru. */
  watchReportsAbout(uid: string, next: (reports: ReportDoc[]) => void, onError?: OnError): Unsubscribe
  /** 2 pesan sebelum, pesan yang dilaporkan, dan 2 sesudah (semua audience). */
  getMessageContext(groupId: string, messageId: string): Promise<MessageDoc[]>
  /** Laporan 'open' menjadi 'in_review' saat pertama dibuka moderator. */
  markInReview(moderatorUid: string, reportId: string): Promise<void>
  decide(moderatorUid: string, reportId: string, decision: ModeratorDecision): Promise<void>
}
