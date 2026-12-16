// Moderasi (Batch 2, Prompt 2.6): blok, lapor, sanksi, dan halaman moderator.
// Halaman dan batch lain mengimpor dari sini saja.

// Blok (dipakai juga A untuk pesan pribadi di Batch 5)
export {
  useBlockedUsers,
  useBlockActions,
  type BlockActions,
  type UseBlockedUsersResult,
} from './useBlockedUsers'

// Sanksi milik user aktif
export { useMySanction, type UseMySanctionResult } from './useMySanction'

// Lapor
export { useReportActions, type UseReportActionsResult } from './useReportActions'
export { reportForGroup, reportForMember, reportForMessage, messageText } from './reportTargets'

// Moderator
export {
  useIsModerator,
  useMessageContext,
  useModeratorActions,
  useReport,
  useReportedUser,
  useReportQueue,
  type ModeratorActions,
  type UseIsModeratorResult,
} from './useModerator'

// Komponen
export { ReportSheet, type ReportSheetProps } from './components/ReportSheet'
export { BlockConfirmSheet, type BlockConfirmSheetProps } from './components/BlockConfirmSheet'
export { BlockedUsersList, type BlockedUsersListProps } from './components/BlockedUsersList'
export { SanctionBanner, type SanctionBannerProps } from './components/SanctionBanner'

// Aturan murni, label, dan kesalahan
export * from './moderationRules'
export * from './labels'
export {
  ModerationError,
  isModerationError,
  moderationErrorMessage,
  type ModerationErrorCode,
} from './moderationErrors'

export type {
  BlockDoc,
  BlockTarget,
  ModerationActor,
  ModeratorDecision,
  NewReport,
  ReportDoc,
  ReportSubject,
} from './types'
