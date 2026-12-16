import { Timestamp } from 'firebase/firestore'
import { toDate, type DateInput } from '../../lib/date'
import type { Report, ReportQuota, Sanction, SanctionEntry, SanctionLevel } from '../../types'
import { activeSanction } from '../groups/groupRules'
import { ModerationError } from './moderationErrors'
import {
  cleanReportNote,
  DECISION_REASON_MAX,
  isClosedReport,
  REPORT_CATEGORIES,
  reportPriority,
  reportsLeftToday,
  SANCTION_LEVELS,
  sanctionLimits,
  sanctionUntil,
  snapshotOf,
} from './moderationRules'
import type { BlockTarget, ModerationActor, ModeratorDecision, NewReport } from './types'

/**
 * Pengecekan yang dipakai bersama implementasi Firestore dan dummy, supaya keduanya
 * menolak hal yang sama dengan kode yang sama. Melempar `ModerationError`.
 */

type SanctionState = Pick<Sanction, 'level' | 'until'> | null | undefined

function requireMode(actor: ModerationActor) {
  if (!actor.mode) throw new ModerationError('limited_mode')
  return actor.mode
}

function requireWrite(sanction: SanctionState, now: DateInput) {
  if (!sanctionLimits(sanction, now).write) throw new ModerationError('sanctioned')
}

/** Data laporan baru tanpa timestamp dan id. */
export type CheckedReport = Omit<Report, 'id' | 'createdAt' | 'updatedAt'>

export function checkReport(
  actor: ModerationActor,
  input: NewReport,
  quota: ReportQuota | null,
  sanction: SanctionState,
  now: DateInput,
): CheckedReport {
  const reporterMode = requireMode(actor)
  requireWrite(sanction, now)
  if (reportsLeftToday(quota, now) <= 0) throw new ModerationError('quota_exceeded')
  if (!REPORT_CATEGORIES.includes(input.category)) throw new ModerationError('invalid_input')
  if (input.reportedUid === actor.uid) throw new ModerationError('self_target')
  if (input.target.kind === 'user' && input.target.uid === actor.uid) {
    throw new ModerationError('self_target')
  }
  const note = cleanReportNote(input.note)
  if (note === null) throw new ModerationError('note_too_long')
  return {
    reporterId: actor.uid,
    reporterMode,
    target: input.target,
    reportedUid: input.reportedUid,
    reportedMode: input.reportedMode,
    category: input.category,
    evidence: {
      ...input.evidence,
      snapshotText: snapshotOf(input.evidence.snapshotText),
      note,
    },
    priority: reportPriority({
      category: input.category,
      reporterMode,
      reportedMode: input.reportedMode,
    }),
    status: 'open',
  }
}

export function checkBlock(
  actor: ModerationActor,
  target: BlockTarget,
  sanction: SanctionState,
  now: DateInput,
) {
  requireMode(actor)
  requireWrite(sanction, now)
  if (!target.uid || target.uid === actor.uid) throw new ModerationError('self_target')
}

export function checkUnblock(actor: ModerationActor, sanction: SanctionState, now: DateInput) {
  requireMode(actor)
  requireWrite(sanction, now)
}

/** Keputusan moderator: laporan masih terbuka dan alasan terisi (maks. 500 karakter). */
export function checkDecision(
  report: Pick<Report, 'status' | 'target' | 'reportedUid'> | null,
  decision: ModeratorDecision,
): string {
  if (!report) throw new ModerationError('not_found')
  if (isClosedReport(report.status)) throw new ModerationError('closed')
  const reason = decision.reason.trim()
  if (!reason) throw new ModerationError('reason_required')
  if (reason.length > DECISION_REASON_MAX) throw new ModerationError('note_too_long')
  if (decision.action === 'delete_message' && report.target.kind !== 'groupMessage') {
    throw new ModerationError('invalid_input')
  }
  if (decision.action === 'sanction') {
    if (!report.reportedUid) throw new ModerationError('invalid_input')
    if (!SANCTION_LEVELS.includes(decision.level)) throw new ModerationError('invalid_input')
  }
  return reason
}

/**
 * Dokumen sanksi setelah tingkat `level` dijatuhkan. Riwayat selalu bertambah. Bila
 * sanksi yang sedang berlaku lebih berat (mis. masih disuspend lalu diberi peringatan),
 * sanksi aktif itu dipertahankan sampai berakhir.
 */
export function nextSanction(
  current: Sanction | null,
  input: {
    uid: string
    level: SanctionLevel
    publicReason: string
    moderatorId: string
    reportId?: string
    now: DateInput
  },
): Sanction {
  const now = toDate(input.now)
  const until = sanctionUntil(input.level, now)
  const entry: SanctionEntry = {
    level: input.level,
    reason: input.publicReason,
    moderatorId: input.moderatorId,
    reportId: input.reportId,
    createdAt: Timestamp.fromDate(now),
    until: until ? Timestamp.fromDate(until) : undefined,
  }
  const active = activeSanction(current, now)
  const rank = (level: SanctionLevel) => SANCTION_LEVELS.indexOf(level)
  const keep = current && active && rank(active) > rank(input.level)
  return {
    uid: input.uid,
    level: keep ? current.level : entry.level,
    until: keep ? current.until : entry.until,
    reason: keep ? current.reason : entry.reason,
    history: [...(current?.history ?? []), entry],
    updatedAt: Timestamp.fromDate(now),
  }
}
