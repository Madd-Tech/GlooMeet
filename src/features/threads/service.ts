import type { WriteBatch } from 'firebase/firestore'
import { auth } from '../../lib/firebase'
import { getMockUser, isMockAuth, mockStatus } from '../auth/mockUsers'
import { groupsService, isMockGroupData } from '../groups/service'
import { firestoreThreads } from './firestoreService'
import { createMockThreads } from './mockService'
import type { CreateThreadInput } from './types'

function mockUid() {
  const uid = isMockAuth
    ? mockStatus() === 'ready'
      ? getMockUser().profile.uid
      : undefined
    : auth.currentUser?.uid
  if (!uid) throw new Error('Masuk dulu untuk membuka utas.')
  return uid
}
export const threadService = isMockGroupData
  ? createMockThreads(groupsService, mockUid)
  : firestoreThreads

/** Buat utas GlooAI. Sertakan rootMessage bila jawaban baru ditulis di batch yang sama.
 * Pemanggil melakukan commit. Untuk pesan anggota gunakan startThreadWithReply. */
export async function createThread(input: CreateThreadInput, batch?: WriteBatch) {
  return threadService.mutate(input.groupId, input.rootMessageId, { type: 'create', input }, batch)
}
/** Buat utas dan balasan pertama secara atomik, atau balas bila utas sudah ada. */
export async function startThreadWithReply(groupId: string, rootMessageId: string, text: string) {
  return threadService.mutate(groupId, rootMessageId, { type: 'start', text })
}
/** Tambah balasan dan perbarui ringkasan serta pengikut dalam satu transaksi. */
export async function replyInThread(groupId: string, threadId: string, text: string) {
  return threadService.mutate(groupId, threadId, { type: 'reply', text })
}
/** Ikuti pembaruan utas ini. */
export async function followThread(groupId: string, threadId: string) {
  return threadService.mutate(groupId, threadId, { type: 'follow' })
}
/** Hentikan notifikasi sampai mengikuti atau membalas lagi. */
export async function unfollowThread(groupId: string, threadId: string) {
  return threadService.mutate(groupId, threadId, { type: 'unfollow' })
}
/** Tutup utas tanpa menghapus riwayat. */
export async function resolveThread(groupId: string, threadId: string) {
  return threadService.mutate(groupId, threadId, { type: 'resolve' })
}
/** Izinkan balasan kembali pada utas selesai. */
export async function reopenThread(groupId: string, threadId: string) {
  return threadService.mutate(groupId, threadId, { type: 'reopen' })
}
/** Ganti judul sebagai pembuat, admin, atau pemilik grup. */
export async function renameThread(groupId: string, threadId: string, title: string) {
  return threadService.mutate(groupId, threadId, { type: 'rename', title })
}
/** Soft delete oleh admin/pemilik. Kosongkan juga preview bila ini balasan terakhir. */
export async function deleteThreadReply(groupId: string, threadId: string, messageId: string) {
  return threadService.mutate(groupId, threadId, { type: 'delete', messageId })
}
/** Konteks GlooAI hanya dari induk, pertanyaan asal, dan balasan terbaru yang terlihat. */
export async function getThreadContextForAgent(
  groupId: string,
  threadId: string,
  { limit = 20 }: { limit?: number } = {},
) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new Error('Batas balasan tidak valid.')
  return threadService.context(groupId, threadId, limit)
}
