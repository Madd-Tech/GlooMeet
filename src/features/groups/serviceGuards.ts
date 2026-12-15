import type { DateInput } from '../../lib/date'
import type {
  Group,
  GroupCreateQuota,
  GroupJoinRequest,
  GroupMember,
  GroupRole,
  Sanction,
} from '../../types'
import { GroupError } from './groupErrors'
import {
  activeSanction,
  canChangeRole,
  canCreateGroupToday,
  canCreateStudentOnlyGroup,
  canEditSettings,
  canJoinGroup,
  canManageMembers,
  canRemoveMember,
  canSendMessage,
  canTransferOwnership,
  isValidCapacity,
} from './groupRules'
import type { GroupActor, GroupSettingsUpdate, NewGroup } from './types'

/**
 * Pengecekan yang dipakai bersama implementasi Firestore dan dummy, supaya keduanya
 * menolak hal yang sama dengan kode kesalahan yang sama. Semua fungsi murni dan
 * melempar `GroupError` bila ditolak.
 */

export const NAME_MAX = 40
export const TOPIC_MAX = 40
export const DESCRIPTION_MAX = 300
export const JOIN_MESSAGE_MAX = 200
export const MESSAGE_MAX = 2000

const TARGET_LEVELS = ['sma_smk', 'university', 'general', 'mixed']

function requireProfile(actor: GroupActor) {
  if (!actor.profile || actor.viewer.limited || !actor.profile.onboardingCompleted) {
    throw new GroupError('limited_mode')
  }
  return actor.profile
}

function cleanText(value: unknown, min: number, max: number): string {
  if (typeof value !== 'string') throw new GroupError('invalid_input')
  const text = value.trim()
  if (text.length < min || text.length > max) throw new GroupError('invalid_input')
  return text
}

/** Membersihkan dan memvalidasi data Buat Grup. */
export function checkNewGroup(
  actor: GroupActor,
  data: NewGroup,
  quota: GroupCreateQuota | null,
  sanction: Pick<Sanction, 'level' | 'until'> | null,
  now: DateInput,
): NewGroup {
  requireProfile(actor)
  if (activeSanction(sanction, now) !== null) throw new GroupError('sanctioned')
  if (!canCreateGroupToday(quota, now)) throw new GroupError('quota_exceeded')
  if (data.studentOnly && !canCreateStudentOnlyGroup(actor.viewer))
    throw new GroupError('forbidden')
  if (!isValidCapacity(data.capacity, 1)) throw new GroupError('invalid_capacity')
  if (data.visibility !== 'public' && data.visibility !== 'private') {
    throw new GroupError('invalid_input')
  }
  if (!TARGET_LEVELS.includes(data.targetLevel)) throw new GroupError('invalid_input')
  return {
    name: cleanText(data.name, 3, NAME_MAX),
    topic: cleanText(data.topic, 2, TOPIC_MAX),
    description: cleanText(data.description, 0, DESCRIPTION_MAX),
    targetLevel: data.targetLevel,
    visibility: data.visibility,
    studentOnly: data.studentOnly === true,
    capacity: data.capacity,
  }
}

interface JoinState {
  group: Pick<Group, 'visibility' | 'studentOnly' | 'capacity' | 'memberCount'> | null
  isMember: boolean
  isBanned: boolean
  sanction: Pick<Sanction, 'level' | 'until'> | null
  now: DateInput
}

/** Bergabung langsung (publik) atau minta bergabung (privat). */
export function checkJoin(
  actor: GroupActor,
  state: JoinState,
  expected: Group['visibility'],
): NonNullable<JoinState['group']> {
  const { group } = state
  if (!group) throw new GroupError('not_found')
  if (group.visibility !== expected) throw new GroupError('forbidden')
  const result = canJoinGroup(actor.viewer, group, {
    isBanned: state.isBanned,
    memberCount: group.memberCount,
    isMember: state.isMember,
    sanction: state.sanction,
    now: state.now,
  })
  if (result !== 'ok') throw new GroupError(result)
  requireProfile(actor)
  return group
}

/** Pemohon yang diterima admin: cek ulang kapasitas, ban, dan khusus pelajar. */
export function checkAccept(
  actorRole: GroupRole | null,
  group: Pick<Group, 'studentOnly' | 'capacity' | 'memberCount'> | null,
  request: Pick<GroupJoinRequest, 'status' | 'accountMode'> | null,
  state: { isMember: boolean; isBanned: boolean },
): void {
  if (!group) throw new GroupError('not_found')
  if (!canManageMembers(actorRole)) throw new GroupError('forbidden')
  if (!request || request.status !== 'pending') throw new GroupError('request_not_found')
  if (state.isMember) throw new GroupError('already_member')
  if (state.isBanned) throw new GroupError('banned')
  if (group.studentOnly && request.accountMode !== 'student') throw new GroupError('student_only')
  if (group.memberCount >= group.capacity) throw new GroupError('full')
}

export function checkManage(actorRole: GroupRole | null): void {
  if (!canManageMembers(actorRole)) throw new GroupError('forbidden')
}

export function checkLeave(member: Pick<GroupMember, 'role'> | null): void {
  if (!member) throw new GroupError('not_member')
  if (member.role === 'owner') throw new GroupError('owner_must_transfer')
}

export function checkRemove(
  actorRole: GroupRole | null,
  target: Pick<GroupMember, 'role'> | null,
): void {
  if (!target) throw new GroupError('not_member')
  if (!canRemoveMember(actorRole, target.role)) throw new GroupError('forbidden')
}

export function checkChangeRole(
  actorRole: GroupRole | null,
  target: Pick<GroupMember, 'role'> | null,
): void {
  if (!target) throw new GroupError('not_member')
  if (!canChangeRole(actorRole, target.role)) throw new GroupError('forbidden')
}

export function checkTransfer(
  actorRole: GroupRole | null,
  actorUid: string,
  targetUid: string,
  target: Pick<GroupMember, 'role'> | null,
): void {
  if (!canTransferOwnership(actorRole)) throw new GroupError('forbidden')
  if (actorUid === targetUid) throw new GroupError('invalid_input')
  if (!target) throw new GroupError('not_member')
}

/** Membersihkan perubahan pengaturan. `memberCount` dipakai untuk cek kapasitas. */
export function checkSettings(
  actorRole: GroupRole | null,
  group: Pick<Group, 'memberCount'> | null,
  partial: GroupSettingsUpdate,
): GroupSettingsUpdate {
  if (!group) throw new GroupError('not_found')
  if (!canEditSettings(actorRole)) throw new GroupError('forbidden')
  const out: GroupSettingsUpdate = {}
  if (partial.name !== undefined) out.name = cleanText(partial.name, 3, NAME_MAX)
  if (partial.topic !== undefined) out.topic = cleanText(partial.topic, 2, TOPIC_MAX)
  if (partial.description !== undefined) {
    out.description = cleanText(partial.description, 0, DESCRIPTION_MAX)
  }
  if (partial.targetLevel !== undefined) {
    if (!TARGET_LEVELS.includes(partial.targetLevel)) throw new GroupError('invalid_input')
    out.targetLevel = partial.targetLevel
  }
  if (partial.visibility !== undefined) {
    if (partial.visibility !== 'public' && partial.visibility !== 'private') {
      throw new GroupError('invalid_input')
    }
    out.visibility = partial.visibility
  }
  if (partial.capacity !== undefined) {
    if (!isValidCapacity(partial.capacity, group.memberCount)) {
      throw new GroupError('invalid_capacity')
    }
    out.capacity = partial.capacity
  }
  return out
}

export function checkJoinMessage(message: string | undefined): string | undefined {
  if (message === undefined) return undefined
  const text = cleanText(message, 0, JOIN_MESSAGE_MAX)
  return text || undefined
}

/** Pesan baru: anggota, tidak sedang disanksi, teks 1–2000 karakter. */
export function checkSend(
  member: Pick<GroupMember, 'role'> | null,
  sanction: Pick<Sanction, 'level' | 'until'> | null,
  text: string,
  now: DateInput,
): string {
  if (!member) throw new GroupError('not_member')
  if (!canSendMessage(member, sanction, now)) throw new GroupError('cannot_send')
  return cleanText(text, 1, MESSAGE_MAX)
}

export function checkDelete(
  actorUid: string,
  actorRole: GroupRole | null,
  message: { senderId: string } | null,
): void {
  if (!message) throw new GroupError('not_found')
  if (message.senderId !== actorUid && !canManageMembers(actorRole)) {
    throw new GroupError('forbidden')
  }
}

export function checkPin(actorRole: GroupRole | null, message: object | null): void {
  if (!message) throw new GroupError('not_found')
  if (!canManageMembers(actorRole)) throw new GroupError('forbidden')
}

/** Data anggota yang disalin dari profil saat bergabung. */
export function memberFromActor(actor: GroupActor, role: GroupRole) {
  const profile = requireProfile(actor)
  return {
    uid: actor.uid,
    role,
    displayName: profile.displayName,
    photoURL: profile.photoURL,
    accountMode: profile.accountMode,
  }
}
