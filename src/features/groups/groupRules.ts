import { isStudent } from '../../lib/accountRules'
import { dayKey, toDate, type DateInput } from '../../lib/date'
import type {
  Group,
  GroupCreateQuota,
  GroupTargetLevel,
  GroupMember,
  GroupRole,
  Sanction,
  SanctionLevel,
  UserProfile,
} from '../../types'
import type { AuthStatus } from '../auth'

/**
 * Aturan grup. Semua fungsi murni (tanpa Firestore), jadi dipakai bersama oleh
 * service, hook, halaman, dan unit test. Rules Firestore menegakkan hal yang sama di server.
 */

export const MIN_CAPACITY = 2
export const MAX_CAPACITY = 100
/** Maksimal grup yang boleh dibuat satu user per hari kalender WIB. */
export const MAX_GROUPS_PER_DAY = 3

/** Siapa yang sedang melihat grup. Buat dengan `groupViewer(status, profile)`. */
export interface GroupViewer {
  /** `null` = belum punya profil (belum onboarding). */
  profile: Pick<UserProfile, 'accountMode' | 'onboardingCompleted'> | null
  /** Mode terbatas: sudah daftar, email belum diverifikasi. */
  limited: boolean
}

/** Membentuk `GroupViewer` dari `useAuth()`. */
export function groupViewer(
  status: AuthStatus,
  profile: Pick<UserProfile, 'accountMode' | 'onboardingCompleted'> | null | undefined,
): GroupViewer {
  return { profile: profile ?? null, limited: status === 'unverified' }
}

function hasCompleteProfile(viewer: GroupViewer): boolean {
  return !viewer.limited && viewer.profile?.onboardingCompleted === true
}

function isStudentViewer(viewer: GroupViewer): boolean {
  return hasCompleteProfile(viewer) && isStudent(viewer.profile)
}

/**
 * Apakah kartu grup muncul untuk `viewer` (Jelajah, Detail, rekomendasi).
 * - Mode terbatas: hanya grup publik yang bukan khusus pelajar.
 * - Grup khusus pelajar: hanya akun pelajar dengan profil lengkap.
 * - Grup privat tetap terlihat kartunya; isinya (chat, anggota, catatan) tetap tertutup.
 */
export function canSeeGroup(
  viewer: GroupViewer,
  group: Pick<Group, 'visibility' | 'studentOnly'>,
): boolean {
  if (viewer.limited) return group.visibility === 'public' && !group.studentOnly
  if (group.studentOnly) return isStudentViewer(viewer)
  return true
}

/**
 * Tingkat sanksi yang sedang berlaku pada `now`, atau `null`.
 * 'warning' tidak membatasi apa pun, jadi dianggap tidak aktif.
 * Sanksi berwaktu berakhir tepat pada `until` (pada detik itu sudah tidak berlaku).
 */
export function activeSanction(
  sanction: Pick<Sanction, 'level' | 'until'> | null | undefined,
  now: DateInput = Date.now(),
): Exclude<SanctionLevel, 'warning'> | null {
  if (!sanction) return null
  if (sanction.level === 'ban') return 'ban'
  if (sanction.level === 'warning' || !sanction.until) return null
  return toDate(now).getTime() < toDate(sanction.until).getTime() ? sanction.level : null
}

export type JoinCheck =
  'ok' | 'full' | 'student_only' | 'limited_mode' | 'banned' | 'sanctioned' | 'already_member'

export interface JoinContext {
  /** Ada dokumen `groups/{id}/bans/{uid}`. */
  isBanned: boolean
  /** Jumlah anggota terbaru (di transaksi: dibaca dari dokumen grup). */
  memberCount: number
  isMember?: boolean
  sanction?: Pick<Sanction, 'level' | 'until'> | null
  now?: DateInput
}

/**
 * Bolehkah `viewer` bergabung (grup publik) atau mengirim permintaan bergabung (grup privat).
 * Urutan cek: sudah anggota → mode terbatas/tanpa profil → disuspend/diblokir platform →
 * dikeluarkan dari grup → khusus pelajar → penuh.
 * Bisu 24 jam tidak menghalangi bergabung, hanya mengirim pesan.
 */
export function canJoinGroup(
  viewer: GroupViewer,
  group: Pick<Group, 'studentOnly' | 'capacity'>,
  ctx: JoinContext,
): JoinCheck {
  if (ctx.isMember) return 'already_member'
  if (!hasCompleteProfile(viewer)) return 'limited_mode'
  const sanction = activeSanction(ctx.sanction, ctx.now)
  if (sanction === 'suspend_7d' || sanction === 'ban') return 'sanctioned'
  if (ctx.isBanned) return 'banned'
  if (group.studentOnly && !isStudentViewer(viewer)) return 'student_only'
  if (ctx.memberCount >= group.capacity) return 'full'
  return 'ok'
}

/** Opsi "Khusus pelajar" hanya untuk akun pelajar, dan tidak bisa diubah setelah grup dibuat. */
export function canCreateStudentOnlyGroup(viewer: GroupViewer): boolean {
  return isStudentViewer(viewer)
}

type Role = GroupRole | null | undefined

/** Menerima/menolak permintaan bergabung dan mengeluarkan anggota. */
export function canManageMembers(role: Role): boolean {
  return role === 'owner' || role === 'admin'
}

/** Mengubah nama, deskripsi, kapasitas, visibilitas, dan catatan grup. */
export function canEditSettings(role: Role): boolean {
  return role === 'owner' || role === 'admin'
}

/**
 * Menjadikan admin atau mengembalikan ke anggota. Hanya pemilik, dan tidak untuk
 * pemilik sendiri (pindah pemilik lewat `canTransferOwnership`).
 */
export function canChangeRole(actorRole: Role, targetRole: Role): boolean {
  return actorRole === 'owner' && (targetRole === 'admin' || targetRole === 'member')
}

/** Pemilik bisa mengeluarkan siapa pun kecuali dirinya; admin hanya anggota biasa. */
export function canRemoveMember(actorRole: Role, targetRole: Role): boolean {
  if (actorRole === 'owner') return targetRole === 'admin' || targetRole === 'member'
  if (actorRole === 'admin') return targetRole === 'member'
  return false
}

export function canTransferOwnership(actorRole: Role): boolean {
  return actorRole === 'owner'
}

/** Kapasitas bilangan bulat 2–100 dan tidak di bawah jumlah anggota sekarang. */
export function isValidCapacity(capacity: number, memberCount = 0): boolean {
  return (
    Number.isInteger(capacity) &&
    capacity >= MIN_CAPACITY &&
    capacity <= MAX_CAPACITY &&
    capacity >= memberCount
  )
}

/** Kuota hari ini; kuota hari lain dianggap 0. */
function countToday(quota: GroupCreateQuota | null | undefined, now: DateInput): number {
  return quota && quota.day === dayKey(now) ? quota.count : 0
}

/** Maksimal 3 grup per hari kalender WIB (berganti tepat pukul 00.00 WIB). */
export function canCreateGroupToday(
  quota: GroupCreateQuota | null | undefined,
  now: DateInput = Date.now(),
): boolean {
  return countToday(quota, now) < MAX_GROUPS_PER_DAY
}

/** Kuota setelah membuat satu grup pada `now`. */
export function nextQuota(
  quota: GroupCreateQuota | null | undefined,
  now: DateInput = Date.now(),
): GroupCreateQuota {
  return { day: dayKey(now), count: countToday(quota, now) + 1 }
}

/** Maksimal grup serupa yang ditampilkan sebelum membuat grup baru. */
export const SIMILAR_GROUPS_MAX = 3
/** Grup dianggap aktif bila ada aktivitas dalam rentang ini. */
export const SIMILAR_ACTIVE_DAYS = 30

/**
 * Grup serupa untuk layar Buat Grup: topik sama, jenjang sama (grup Campuran cocok
 * dengan jenjang mana pun), masih aktif dalam 30 hari, urut aktivitas terbaru, maks. 3.
 * Visibilitas (`canSeeGroup`) disaring oleh service sebelum fungsi ini.
 */
export function pickSimilarGroups<
  T extends Pick<Group, 'topic' | 'targetLevel' | 'lastActivityAt'>,
>(groups: T[], topic: string, level: GroupTargetLevel, now: DateInput = Date.now()): T[] {
  const clean = topic.trim()
  if (!clean) return []
  const since = toDate(now).getTime() - SIMILAR_ACTIVE_DAYS * 86_400_000
  return groups
    .filter(
      (g) =>
        g.topic === clean &&
        (g.targetLevel === level || g.targetLevel === 'mixed' || level === 'mixed') &&
        toDate(g.lastActivityAt).getTime() >= since,
    )
    .sort((a, b) => toDate(b.lastActivityAt).getTime() - toDate(a.lastActivityAt).getTime())
    .slice(0, SIMILAR_GROUPS_MAX)
}

/** Alasan layar Buat Grup tidak bisa dipakai, atau `null` bila boleh. */
export type CreateBlock = 'limited_mode' | 'sanctioned' | 'quota_exceeded'

/**
 * Bolehkah `viewer` membuka form Buat Grup. Mode terbatas atau belum onboarding →
 * `limited_mode`; sanksi aktif apa pun (termasuk bisu 24 jam) → `sanctioned`;
 * sudah 3 grup hari ini → `quota_exceeded`.
 */
export function createGroupBlock(
  viewer: GroupViewer,
  quota: GroupCreateQuota | null | undefined,
  sanction: Pick<Sanction, 'level' | 'until'> | null | undefined,
  now: DateInput = Date.now(),
): CreateBlock | null {
  if (!hasCompleteProfile(viewer)) return 'limited_mode'
  if (activeSanction(sanction, now) !== null) return 'sanctioned'
  if (!canCreateGroupToday(quota, now)) return 'quota_exceeded'
  return null
}

/** Mengirim pesan: harus anggota dan tidak sedang dibisukan, disuspend, atau diblokir. */
export function canSendMessage(
  membership: Pick<GroupMember, 'role'> | null | undefined,
  sanction: Pick<Sanction, 'level' | 'until'> | null | undefined,
  now: DateInput = Date.now(),
): boolean {
  if (!membership) return false
  return activeSanction(sanction, now) === null
}
