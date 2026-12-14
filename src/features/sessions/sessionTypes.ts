import type {
  Attendance,
  Group,
  GroupMember,
  Session,
  SessionParent,
  UserProfile,
} from '../../types'
import type { DateInput } from '../../lib/date'

export type Viewer = Pick<UserProfile, 'uid' | 'displayName' | 'accountMode' | 'emailVerified'>
export type SessionInput = Pick<
  Session,
  | 'parent'
  | 'title'
  | 'startAt'
  | 'durationMinutes'
  | 'minParticipants'
  | 'maxParticipants'
  | 'meetingLink'
> & { postToChat?: boolean }
export type SessionEdit = Partial<Omit<SessionInput, 'parent' | 'postToChat' | 'meetingLink'>> & {
  meetingLink?: string | null
}
export type TimeRange = { from: DateInput; to: DateInput }
export type SessionPhase =
  'upcoming' | 'checkin_open' | 'live' | 'confirming' | 'closed' | 'cancelled'
// Kontrak lokal sampai Batch 2 menyediakan aturan sanksi dan kebijakan grup.
export type SessionGroup = Pick<Group, 'id' | 'topic' | 'capacity' | 'ownerId'> & {
  sessionCreatePolicy?: 'admins' | 'members'
}
export type Membership = Pick<GroupMember, 'uid' | 'role'> & { sanctioned?: boolean }
export type ParentContext =
  | { kind: 'group'; id: string; group: SessionGroup; membership: Membership | null }
  | { kind: 'chat'; id: string; participants: Viewer[] }
export type SessionQuery = { parent: SessionParent; uid?: never } | { uid: string; parent?: never }
export type QueryOptions = SessionQuery & { from: number; to?: number }
export type Change = { patch?: Partial<Session>; attendance?: Attendance }
