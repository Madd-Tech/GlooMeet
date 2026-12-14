import type { Timestamp } from 'firebase/firestore'

export type ReportTarget =
  | { kind: 'user'; uid: string }
  | { kind: 'group'; groupId: string }
  | { kind: 'groupMessage'; groupId: string; messageId: string }
  | { kind: 'chatMessage'; chatId: string; messageId: string }

export type ReportCategory =
  | 'harassment'
  | 'spam'
  | 'inappropriate'
  | 'minor_safety'
  | 'impersonation'
  | 'other'

/** 'high' otomatis untuk minor_safety. */
export type ReportPriority = 'low' | 'normal' | 'high'

export type ReportStatus = 'open' | 'in_review' | 'resolved' | 'dismissed'

export interface ReportEvidence {
  /** Salinan teks saat dilaporkan, agar tetap ada walau pesan dihapus. */
  snapshotText?: string
  note?: string
}

export type ReportAction = 'none' | 'warn' | 'remove_content' | 'suspend' | 'ban'

export interface ReportDecision {
  action: ReportAction
  reason: string
  moderatorId: string
  decidedAt: Timestamp
}

/** Dokumen `reports/{reportId}`. Pelapor hanya bisa membuat; status & keputusan ditulis moderator. */
export interface Report {
  id: string
  reporterId: string
  target: ReportTarget
  category: ReportCategory
  evidence: ReportEvidence
  priority: ReportPriority
  status: ReportStatus
  decision?: ReportDecision
  createdAt: Timestamp
}

/**
 * Dokumen `blocks/{blockerUid}_{blockedUid}` (berarah, tidak diurutkan).
 * Pemblokir tidak melihat pesan dari yang diblokir, dan keduanya tidak bisa saling mengirim pesan pribadi.
 */
export interface Block {
  blockerUid: string
  blockedUid: string
  createdAt: Timestamp
}

/** Sanksi bertingkat: Peringatan → Bisu 24 jam → Suspend 7 hari → Blokir permanen. */
export type SanctionLevel = 'warning' | 'mute_24h' | 'suspend_7d' | 'ban'

export interface SanctionEntry {
  level: SanctionLevel
  reason: string
  moderatorId: string
  /** Laporan yang menjadi dasar sanksi, bila ada. */
  reportId?: string
  createdAt: Timestamp
  /** Akhir sanksi untuk mute_24h dan suspend_7d. */
  until?: Timestamp
}

/**
 * Dokumen `sanctions/{uid}`: sanksi aktif terakhir plus riwayatnya.
 * Hanya ditulis moderator (lihat `moderators/{uid}`).
 */
export interface Sanction {
  uid: string
  /** Sanksi terakhir yang dijatuhkan. */
  level: SanctionLevel
  /** Akhir sanksi terakhir. Kosong untuk 'warning' dan 'ban'. */
  until?: Timestamp
  history: SanctionEntry[]
  updatedAt: Timestamp
}

/** Dokumen `moderators/{uid}`. Hanya diisi manual dari Firebase Console. */
export interface Moderator {
  uid: string
  createdAt: Timestamp
}
