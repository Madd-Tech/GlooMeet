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
