import type {
  AccountMode,
  GroupBan,
  GroupNote,
  Group,
  GroupCreateQuota,
  GroupJoinRequest,
  GroupMember,
  GroupRole,
  GroupTargetLevel,
  Message,
  Sanction,
  UserProfile,
} from '../../types'
import type { WithId } from '../../lib/firestore/converter'
import type { GroupViewer, JoinCheck } from './groupRules'

/**
 * User yang menjalankan aksi. Dibentuk oleh `useGroupActions()` dari `useAuth()`;
 * halaman tidak perlu membuatnya sendiri.
 */
export interface GroupActor {
  uid: string
  profile: Pick<
    UserProfile,
    'displayName' | 'photoURL' | 'accountMode' | 'onboardingCompleted'
  > | null
  viewer: GroupViewer
}

export type GroupDoc = WithId<Group>
export type GroupMemberDoc = WithId<GroupMember>
export type GroupJoinRequestDoc = WithId<GroupJoinRequest>
export type MessageDoc = WithId<Message> & { pending?: boolean }
export type ChatCursor = Pick<Message, 'createdAt' | 'id'>
export interface SendContext {
  id: string
  member: GroupMemberDoc
  sanction: JoinBlockers['sanction']
}
export interface ChatQuery {
  mode: AccountMode
  before?: ChatCursor
}
export const MESSAGE_PAGE_SIZE = 50

/** Keanggotaan user di satu grup (hasil `watchMyMemberships`). */
export interface Membership {
  groupId: string
  member: GroupMemberDoc
}

/** Data yang diisi di layar Buat Grup. */
export type NewGroup = Pick<
  Group,
  'name' | 'topic' | 'targetLevel' | 'description' | 'visibility' | 'studentOnly' | 'capacity'
>

/** Field yang boleh diubah lewat Pengaturan Grup. `studentOnly` tidak bisa diubah setelah dibuat. */
export type GroupSettingsUpdate = Partial<
  Pick<Group, 'name' | 'topic' | 'targetLevel' | 'description' | 'visibility' | 'capacity'>
>

export interface ListGroupsOptions {
  topic?: string
  /** Jenjang. Grup 'mixed' (Campuran) ikut muncul di setiap jenjang. */
  level?: GroupTargetLevel
  /** `nextCursor` dari halaman sebelumnya. */
  cursor?: string | null
  /** Default 20. */
  pageSize?: number
}

export interface GroupPage {
  groups: GroupDoc[]
  /** `null` = tidak ada halaman berikutnya. */
  nextCursor: string | null
}

/** Hal di luar grup yang menghalangi user bergabung (dibaca untuk `canJoinGroup`). */
export interface JoinBlockers {
  /** Ada dokumen `groups/{id}/bans/{uid}`. */
  isBanned: boolean
  /** Dokumen `sanctions/{uid}`, `null` bila tidak ada. */
  sanction: Pick<Sanction, 'level' | 'until'> | null
}

/** Yang dibaca sebelum form Buat Grup dibuka (lihat `createGroupBlock`). */
export interface CreateBlockers {
  /** Dokumen `groupCreateQuotas/{uid}`, `null` bila belum pernah membuat grup. */
  quota: GroupCreateQuota | null
  /** Dokumen `sanctions/{uid}`, `null` bila tidak ada. */
  sanction: Pick<Sanction, 'level' | 'until'> | null
}

export type Unsubscribe = () => void
export type OnError = (error: Error) => void

/** Peran yang bisa diberikan lewat `setMemberRole`. Pemilik dipindah lewat `transferOwnership`. */
export type AssignableRole = Exclude<GroupRole, 'owner'>

/**
 * Kontrak data grup. Ada dua implementasi dengan bentuk yang sama:
 * Firestore (`firestoreService.ts`) dan in-memory (`mockService.ts`, VITE_USE_MOCK_DATA=true).
 * Layar tidak memanggil ini langsung; pakai hook dan `useGroupActions()`.
 *
 * Aksi yang gagal melempar `GroupError` (lihat `groupErrors.ts`); tampilkan ke user
 * lewat `groupErrorMessage(error)`.
 */
export interface GroupsService {
  // Baca sekali
  listGroups(viewer: GroupViewer, options?: ListGroupsOptions): Promise<GroupPage>
  listRecommendedGroups(viewer: GroupViewer, interests: string[]): Promise<GroupDoc[]>
  /** Grup aktif dengan topik dan jenjang sama, maks. 3 (lihat `pickSimilarGroups`). */
  findSimilarGroups(
    viewer: GroupViewer,
    topic: string,
    level: GroupTargetLevel,
  ): Promise<GroupDoc[]>
  getGroup(groupId: string): Promise<GroupDoc | null>

  // Aksi
  /**
   * Mengembalikan id grup baru. Satu transaksi: dokumen grup, anggota pemilik
   * (memberCount 1), dan `groupCreateQuotas/{uid}`. Ditolak bila kuota hari ini habis
   * atau user sedang disanksi.
   */
  createGroup(actor: GroupActor, data: NewGroup): Promise<string>
  joinPublicGroup(actor: GroupActor, groupId: string): Promise<void>
  requestToJoin(actor: GroupActor, groupId: string, message?: string): Promise<void>
  cancelJoinRequest(actor: GroupActor, groupId: string): Promise<void>
  acceptJoinRequest(actor: GroupActor, groupId: string, uid: string): Promise<void>
  rejectJoinRequest(actor: GroupActor, groupId: string, uid: string): Promise<void>
  /** Pemilik harus memindahkan kepemilikan dulu. */
  leaveGroup(actor: GroupActor, groupId: string): Promise<void>
  /** `ban: true` = tidak bisa bergabung lagi (dokumen `bans/{uid}`). */
  removeMember(
    actor: GroupActor,
    groupId: string,
    uid: string,
    options?: { ban?: boolean },
  ): Promise<void>
  setMemberRole(
    actor: GroupActor,
    groupId: string,
    uid: string,
    role: AssignableRole,
  ): Promise<void>
  /** Pemilik lama menjadi admin. */
  transferOwnership(actor: GroupActor, groupId: string, uid: string): Promise<void>
  revokeBan(actor: GroupActor, groupId: string, uid: string): Promise<void>
  updateGroupSettings(
    actor: GroupActor,
    groupId: string,
    partial: GroupSettingsUpdate,
    note?: string,
  ): Promise<void>
  /** Mengembalikan id pesan baru. */
  sendMessage(
    actor: GroupActor,
    groupId: string,
    text: string,
    context?: SendContext,
  ): Promise<string>
  /** Soft delete oleh admin atau pemilik. */
  deleteMessage(actor: GroupActor, groupId: string, messageId: string): Promise<void>
  setPinned(actor: GroupActor, groupId: string, messageId: string, pinned: boolean): Promise<void>

  // Moderator platform (dipanggil dari features/moderation, bukan dari layar grup)
  /**
   * Pesan di sekitar `messageId` (semua audience), urut waktu: maks. `before` pesan
   * sebelum, pesan itu, dan `after` sesudah. Kosong bila pesannya tidak ada.
   */
  getMessageContext(
    groupId: string,
    messageId: string,
    before: number,
    after: number,
  ): Promise<MessageDoc[]>
  /**
   * Soft delete oleh moderator platform: tampil "Pesan ini dihapus moderator".
   * Tidak butuh keanggotaan grup; rules memeriksa `moderators/{uid}`.
   */
  moderatorDeleteMessage(moderatorUid: string, groupId: string, messageId: string): Promise<void>

  // Realtime. Setiap watch* mengembalikan fungsi untuk berhenti mendengarkan.
  watchGroup(
    groupId: string,
    next: (group: GroupDoc | null) => void,
    onError?: OnError,
  ): Unsubscribe
  watchMembers(
    groupId: string,
    next: (members: GroupMemberDoc[]) => void,
    onError?: OnError,
  ): Unsubscribe
  watchMember(
    groupId: string,
    uid: string,
    next: (member: GroupMemberDoc | null) => void,
    onError?: OnError,
  ): Unsubscribe
  watchJoinRequest(
    groupId: string,
    uid: string,
    next: (request: GroupJoinRequestDoc | null) => void,
    onError?: OnError,
  ): Unsubscribe
  /** Ban grup dan sanksi platform milik `uid` (user hanya boleh membaca miliknya sendiri). */
  watchJoinBlockers(
    groupId: string,
    uid: string,
    next: (blockers: JoinBlockers) => void,
    onError?: OnError,
  ): Unsubscribe
  /** Kuota buat grup hari ini dan sanksi milik `uid` (user hanya boleh membaca miliknya sendiri). */
  watchCreateBlockers(
    uid: string,
    next: (blockers: CreateBlockers) => void,
    onError?: OnError,
  ): Unsubscribe
  /** Permintaan bergabung yang masih pending (untuk admin). */
  watchPendingJoinRequests(
    groupId: string,
    next: (requests: GroupJoinRequestDoc[]) => void,
    onError?: OnError,
  ): Unsubscribe
  watchMyMemberships(
    uid: string,
    next: (memberships: Membership[]) => void,
    onError?: OnError,
  ): Unsubscribe
  watchNote(groupId: string, next: (note: GroupNote | null) => void, onError?: OnError): Unsubscribe
  watchBans(groupId: string, next: (bans: GroupBan[]) => void, onError?: OnError): Unsubscribe
  watchPins(
    groupId: string,
    mode: AccountMode,
    next: (pins: MessageDoc[]) => void,
    onError?: OnError,
  ): Unsubscribe
  /** Halaman realtime, terurut menurut waktu lalu ID, hanya audience yang sesuai. */
  watchMessages(
    groupId: string,
    options: ChatQuery,
    next: (messages: MessageDoc[]) => void,
    onError?: OnError,
  ): Unsubscribe
}

export type GroupErrorCode =
  | Exclude<JoinCheck, 'ok'>
  | 'not_found'
  | 'not_member'
  | 'forbidden'
  | 'invalid_input'
  | 'invalid_capacity'
  | 'note_too_long'
  | 'quota_exceeded'
  | 'owner_must_transfer'
  | 'request_not_found'
  | 'cannot_send'
  | 'pin_limit'
