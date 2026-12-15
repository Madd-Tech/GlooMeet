import { canOneOnOneSession } from '../../lib/accountRules'
import { toDate, type DateInput } from '../../lib/date'
import type { Session, Attendance } from '../../types'
import type {
  Membership,
  SessionGroup,
  SessionInput,
  Viewer,
  SessionPhase,
  ParentContext,
} from './sessionTypes'

export const minute = 60000
export const day = 1440 * minute
export function canCreateSession(
  viewer: Viewer,
  parent: Pick<ParentContext, 'kind' | 'id'> & { participants?: Viewer[] },
  membership?: Membership | null,
  group?: SessionGroup,
) {
  if (!viewer.emailVerified) return false
  if (parent.kind === 'chat') {
    const people = parent.participants ?? []
    const other = people.find((p) => p.uid !== viewer.uid)
    return (
      people.length === 2 &&
      people.some((p) => p.uid === viewer.uid) &&
      canOneOnOneSession(viewer, other)
    )
  }
  return (
    !!group &&
    group.id === parent.id &&
    membership?.uid === viewer.uid &&
    !membership.sanctioned &&
    (group.ownerId === viewer.uid ||
      membership.role === 'owner' ||
      membership.role === 'admin' ||
      group.sessionCreatePolicy === 'members')
  )
}
export function validateSessionInput(
  input: SessionInput,
  {
    groupCapacity,
    now,
    unchangedStart = false,
  }: { groupCapacity: number; now: DateInput; unchangedStart?: boolean },
) {
  const errors: Partial<Record<keyof SessionInput, string>> = {}
  const { title, startAt, durationMinutes, minParticipants, maxParticipants, meetingLink } = input
  if (title.trim().length < 3 || title.trim().length > 80)
    errors.title = 'Judul harus terdiri dari 3–80 karakter.'
  if (durationMinutes < 30 || durationMinutes > 180 || durationMinutes % 15 !== 0)
    errors.durationMinutes = 'Pilih durasi 30–180 menit dalam kelipatan 15 menit.'
  const delta = startAt.toMillis() - toDate(now).getTime()
  if (!unchangedStart && (delta < 15 * minute || delta > 60 * day))
    errors.startAt = 'Pilih waktu mulai antara 15 menit dan 60 hari dari sekarang.'
  const limit = input.parent.kind === 'chat' ? 2 : Math.min(100, groupCapacity)
  if (!Number.isInteger(minParticipants) || minParticipants < 2)
    errors.minParticipants = 'Minimal harus ada 2 peserta.'
  if (
    !Number.isInteger(maxParticipants) ||
    maxParticipants < minParticipants ||
    maxParticipants > limit
  )
    errors.maxParticipants =
      'Jumlah maksimal harus memenuhi jumlah minimal dan tidak melebihi ' + limit + ' peserta.'
  if (meetingLink && (!/^https:\/\//i.test(meetingLink) || !URL.canParse(meetingLink)))
    errors.meetingLink = 'Gunakan tautan HTTPS yang valid.'
  return errors
}
export function meetDurationWarning(durationMinutes: number, maxParticipants: number) {
  return durationMinutes > 60 && maxParticipants >= 3
}

export function phaseBoundaries(s: Session) {
  const start = s.startAt.toMillis(),
    end = s.endAt.toMillis()
  return [start - 15 * minute, start, end, end + day]
}
export function getSessionPhase(s: Session, now: DateInput): SessionPhase {
  if (s.status === 'cancelled') return 'cancelled'
  const [open, start, end, close] = phaseBoundaries(s),
    t = toDate(now).getTime()
  return t < open
    ? 'upcoming'
    : t < start
      ? 'checkin_open'
      : t < end
        ? 'live'
        : t < close
          ? 'confirming'
          : 'closed'
}
function noSeat(s: Session, uid: string) {
  return !s.goingUids.includes(uid) && s.goingUids.length >= s.maxParticipants
}
export function canCheckIn(
  s: Session,
  uid: string,
  now: DateInput,
  myAttendance?: Attendance | null,
) {
  if (s.status === 'cancelled') return 'cancelled'
  if (myAttendance?.uid === uid) return 'already'
  const t = toDate(now).getTime(),
    start = s.startAt.toMillis()
  if (t < start - 15 * minute) return 'too_early'
  if (t >= s.endAt.toMillis() || t > start + 30 * minute) return 'too_late'
  return noSeat(s, uid) ? 'full' : 'ok'
}
export function canRsvp(s: Session, uid: string, now: DateInput) {
  if (s.status === 'cancelled') return 'cancelled'
  if (toDate(now).getTime() >= s.startAt.toMillis()) return 'closed'
  return noSeat(s, uid) ? 'full' : 'ok'
}
export function computeAttendanceResult(s: Session, attendances: Attendance[]) {
  const records = new Map(attendances.map((a) => [a.uid, a]))
  const valid = new Set<string>(),
    manualUids: string[] = [],
    pairs: [string, string][] = []
  for (const a of records.values()) {
    if (a.method === 'manual') {
      manualUids.push(a.uid)
      if (s.parent.kind === 'group') valid.add(a.uid)
    }
    for (const uid of new Set(a.confirmedUids)) {
      const b = records.get(uid)
      if (!b || uid === a.uid) continue
      const mutual = b.confirmedUids.includes(a.uid)
      if (s.parent.kind === 'group' || mutual) valid.add(uid)
      if (mutual && a.method === 'button' && b.method === 'button' && a.uid < uid)
        pairs.push([a.uid, uid])
    }
  }
  return {
    validUids: [...valid],
    manualUids,
    happened: s.status !== 'cancelled' && valid.size >= s.minParticipants,
    pairs,
  }
}
export function findConflicts(
  candidate: Pick<Session, 'startAt' | 'endAt'> & Partial<Pick<Session, 'id' | 'status'>>,
  sessions: Session[],
) {
  return sessions.filter(
    (s) =>
      s.id !== candidate.id &&
      s.status !== 'cancelled' &&
      candidate.status !== 'cancelled' &&
      s.startAt.toMillis() < candidate.endAt.toMillis() &&
      s.endAt.toMillis() > candidate.startAt.toMillis(),
  )
}
