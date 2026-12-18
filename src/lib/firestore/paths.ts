import { collection, collectionGroup, doc } from 'firebase/firestore'
import { db } from '../firebase'
import { converter } from './converter'
import type {
  Affinity,
  AgentRun,
  Attendance,
  Chat,
  ChatRequest,
  ChatRequestQuota,
  ReadMarker,
  ReadMarkerKey,
  Block,
  Group,
  GroupBan,
  GroupCreateQuota,
  GroupJoinRequest,
  GroupMember,
  GroupMemberChange,
  GroupNote,
  Lesson,
  LearningPath,
  LearningUnit,
  LessonProgress,
  Message,
  Moderator,
  Notification,
  Report,
  ReportQuota,
  Sanction,
  Session,
  Thread,
  UserProfile,
  UserStats,
} from '../../types'

/** Nama koleksi Firestore. Satu-satunya tempat string ini ditulis. */
export const COLLECTIONS = {
  users: 'users',
  notifications: 'notifications', // sub: users/{uid}/notifications
  lessonProgress: 'lessonProgress', // sub: users/{uid}/lessonProgress
  groups: 'groups',
  threads: 'threads',
  members: 'members', // sub: groups/{groupId}/members
  joinRequests: 'joinRequests', // sub: groups/{groupId}/joinRequests
  bans: 'bans', // sub: groups/{groupId}/bans
  meta: 'meta', // sub: groups/{groupId}/meta (dokumen 'note')
  groupCreateQuotas: 'groupCreateQuotas',
  messages: 'messages', // sub: groups/{groupId}/messages, chats/{chatId}/messages
  chats: 'chats',
  chatRequests: 'chatRequests',
  chatRequestQuotas: 'chatRequestQuotas',
  readMarkers: 'readMarkers',
  items: 'items',
  sessions: 'sessions',
  googleTokens: 'googleTokens',
  attendance: 'attendance', // sub: sessions/{sessionId}/attendance
  userStats: 'userStats',
  affinities: 'affinities',
  agentRuns: 'agentRuns',
  reports: 'reports',
  reportQuotas: 'reportQuotas',
  blocks: 'blocks',
  sanctions: 'sanctions',
  moderators: 'moderators',
  learningPaths: 'learningPaths',
  learningUnits: 'learningUnits',
  lessons: 'lessons',
} as const

const C = COLLECTIONS

/** Id pasangan yang tidak bergantung urutan: uid diurutkan lalu digabung '_'. */
function pairId(uidA: string, uidB: string): string {
  if (uidA === uidB) throw new Error('pairId butuh dua uid yang berbeda')
  return [uidA, uidB].sort().join('_')
}

/** Id dokumen afinitas: affinityId(a, b) === affinityId(b, a). */
export const affinityId = pairId

/** Id dokumen chat pribadi antara dua orang: chatId(a, b) === chatId(b, a). */
export const chatId = pairId

// Users
export const usersCol = () => collection(db, C.users).withConverter(converter<UserProfile>())
export const userDoc = (uid: string) =>
  doc(db, C.users, uid).withConverter(converter<UserProfile>())
export const userNotifications = (uid: string) =>
  collection(db, C.users, uid, C.notifications).withConverter(converter<Notification>())
export const userNotification = (uid: string, notificationId: string) =>
  doc(db, C.users, uid, C.notifications, notificationId).withConverter(converter<Notification>())
export const userStatsDoc = (uid: string) =>
  doc(db, C.userStats, uid).withConverter(converter<UserStats>())

// Groups
export const groupsCol = () => collection(db, C.groups).withConverter(converter<Group>())
export const groupDoc = (groupId: string) =>
  doc(db, C.groups, groupId).withConverter(converter<Group>())
export const groupMembers = (groupId: string) =>
  collection(db, C.groups, groupId, C.members).withConverter(converter<GroupMember>())
export const groupMember = (groupId: string, uid: string) =>
  doc(db, C.groups, groupId, C.members, uid).withConverter(converter<GroupMember>())
export const groupJoinRequests = (groupId: string) =>
  collection(db, C.groups, groupId, C.joinRequests).withConverter(converter<GroupJoinRequest>())
export const groupJoinRequest = (groupId: string, uid: string) =>
  doc(db, C.groups, groupId, C.joinRequests, uid).withConverter(converter<GroupJoinRequest>())
export const groupMessages = (groupId: string) =>
  collection(db, C.groups, groupId, C.messages).withConverter(converter<Message>())
export const groupMessage = (groupId: string, messageId: string) =>
  doc(db, C.groups, groupId, C.messages, messageId).withConverter(converter<Message>())
export const groupBans = (groupId: string) =>
  collection(db, C.groups, groupId, C.bans).withConverter(converter<GroupBan>())
export const groupBan = (groupId: string, uid: string) =>
  doc(db, C.groups, groupId, C.bans, uid).withConverter(converter<GroupBan>())
/** Catatan tersemat grup, hanya untuk anggota. */
export const groupNoteDoc = (groupId: string) =>
  doc(db, C.groups, groupId, C.meta, 'note').withConverter(converter<GroupNote>())
/** Hanya ID untuk menjaga batas global secara atomik. Isi tetap difilter melalui audience. */
export const groupPinsDoc = (groupId: string) =>
  doc(db, C.groups, groupId, C.meta, 'pins').withConverter(converter<{ ids: string[] }>())
/** Penanda perubahan anggota untuk rules `memberCount`. Ditulis bersama join/keluar. */
export const groupMemberChangeDoc = (groupId: string) =>
  doc(db, C.groups, groupId, C.meta, 'memberChange').withConverter(converter<GroupMemberChange>())
export const groupCreateQuotaDoc = (uid: string) =>
  doc(db, C.groupCreateQuotas, uid).withConverter(converter<GroupCreateQuota>())

// Utas grup
/** Daftar utas dalam satu grup. */
export const threads = (groupId: string) =>
  collection(db, C.groups, groupId, C.threads).withConverter(converter<Thread>())
/** ID utas selalu sama dengan ID pesan induk di chat grup. */
export const thread = (groupId: string, threadId: string) => doc(threads(groupId), threadId)
/** Balasan terpisah dari pesan utama. */
export const threadMessages = (groupId: string, threadId: string) =>
  collection(thread(groupId, threadId), C.messages).withConverter(converter<Message>())
/** Untuk kueri pengikut lintas grup. Wajib dibatasi menurut uid dan audience. */
export const allGroupThreads = () => collectionGroup(db, C.threads).withConverter(converter<Thread>())

// Chats
export const chatsCol = () => collection(db, C.chats).withConverter(converter<Chat>())
export const chatDoc = (id: string) => doc(db, C.chats, id).withConverter(converter<Chat>())
export const chatMessages = (id: string) =>
  collection(db, C.chats, id, C.messages).withConverter(converter<Message>())
export const chatMessage = (id: string, messageId: string) =>
  doc(db, C.chats, id, C.messages, messageId).withConverter(converter<Message>())
export const chatRequestsCol = () =>
  collection(db, C.chatRequests).withConverter(converter<ChatRequest>())
export const chatRequestDoc = (requestId: string) =>
  doc(db, C.chatRequests, requestId).withConverter(converter<ChatRequest>())

export const chats = chatsCol
export const chat = chatDoc
export const chatRequests = chatRequestsCol
/** ID berarah agar dua permintaan berlawanan bisa dibedakan. */
export const chatRequest = (fromUid: string, toUid: string) =>
  chatRequestDoc(`${fromUid}_${toUid}`)
export const chatRequestQuota = (uid: string) =>
  doc(db, C.chatRequestQuotas, uid).withConverter(converter<ChatRequestQuota>())

/** Notifikasi tersimpan Batch 5, terpisah dari path lama di users. */
export const notificationItems = (uid: string) =>
  collection(db, C.notifications, uid, C.items).withConverter(converter<Notification>())
export const notificationItem = (uid: string, id: string) => doc(notificationItems(uid), id)
export const readMarkers = (uid: string) =>
  collection(db, C.readMarkers, uid, C.items).withConverter(converter<ReadMarker>())
export const readMarker = (uid: string, key: ReadMarkerKey) => doc(readMarkers(uid), key)

// Sessions
export const sessionsCol = () => collection(db, C.sessions).withConverter(converter<Session>())
export const sessionDoc = (sessionId: string) =>
  doc(db, C.sessions, sessionId).withConverter(converter<Session>())
export const sessionAttendanceCol = (sessionId: string) =>
  collection(db, C.sessions, sessionId, C.attendance).withConverter(converter<Attendance>())
export const sessionAttendance = (sessionId: string, uid: string) =>
  doc(db, C.sessions, sessionId, C.attendance, uid).withConverter(converter<Attendance>())

export const sessions = sessionsCol
export const session = sessionDoc
/** Lokasi token khusus server. Klien tidak membaca atau menulis token. */
export const googleTokens = (uid: string) => doc(db, C.googleTokens, uid)

// Stats & afinitas
export const affinityDoc = (uidA: string, uidB: string) =>
  doc(db, C.affinities, affinityId(uidA, uidB)).withConverter(converter<Affinity>())

// GlooAI & moderasi
export const agentRunDoc = (runId: string) =>
  doc(db, C.agentRuns, runId).withConverter(converter<AgentRun>())
export const reportsCol = () => collection(db, C.reports).withConverter(converter<Report>())
export const reportDoc = (reportId: string) =>
  doc(db, C.reports, reportId).withConverter(converter<Report>())
/** Kuota laporan harian milik `uid` (maks. 10 per hari WIB). */
export const reportQuotaDoc = (uid: string) =>
  doc(db, C.reportQuotas, uid).withConverter(converter<ReportQuota>())
export const blocksCol = () => collection(db, C.blocks).withConverter(converter<Block>())
/** Id berarah: blockDoc(a, b) ≠ blockDoc(b, a). */
export const blockDoc = (blockerUid: string, blockedUid: string) =>
  doc(db, C.blocks, `${blockerUid}_${blockedUid}`).withConverter(converter<Block>())
export const sanctionDoc = (uid: string) =>
  doc(db, C.sanctions, uid).withConverter(converter<Sanction>())
export const moderatorDoc = (uid: string) =>
  doc(db, C.moderators, uid).withConverter(converter<Moderator>())

// Belajar
export const learningPathsCol = () =>
  collection(db, C.learningPaths).withConverter(converter<LearningPath>())
export const learningPathDoc = (pathId: string) =>
  doc(db, C.learningPaths, pathId).withConverter(converter<LearningPath>())
export const learningUnitDoc = (unitId: string) =>
  doc(db, C.learningUnits, unitId).withConverter(converter<LearningUnit>())
export const lessonDoc = (lessonId: string) =>
  doc(db, C.lessons, lessonId).withConverter(converter<Lesson>())
export const lessonProgressDoc = (uid: string, lessonId: string) =>
  doc(db, C.users, uid, C.lessonProgress, lessonId).withConverter(converter<LessonProgress>())
