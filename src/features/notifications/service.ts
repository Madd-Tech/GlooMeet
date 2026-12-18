import { Timestamp, type WriteBatch } from 'firebase/firestore'
import { notificationItem, notificationItems } from '../../lib/firestore/paths'
import type { Notification } from '../../types'
import { actor, newItem, store, type Writer } from '../messaging/store'
import { markRead } from '../readState/service'
import { now } from '../sessions/clock'

export type NotificationInput = Pick<Notification, 'type' | 'ref' | 'result'>
const required: Record<Notification['type'], keyof Notification['ref'] | null> = {
  chat_request: 'requestId',
  chat_request_accepted: 'chatId',
  group_join_result: 'groupId',
  sanction: null,
  session_cancelled: 'sessionId',
  session_updated: 'sessionId',
  approval_pending: 'groupId',
  affinity_progress: null,
  affinity_special: null,
}
/** Salin hanya field referensi yang diizinkan. */
export function checkedNotification(input: NotificationInput): NotificationInput {
  const { type, result } = input
  if (!Object.hasOwn(required, type)) throw Error('Jenis notifikasi tidak dikenal.')
  const ref: Notification['ref'] = {}
  for (const key of ['groupId', 'chatId', 'requestId', 'sessionId', 'threadId'] as const) {
    const value = input.ref[key]
    if (value === undefined) continue
    if (typeof value !== 'string' || !value || /[\s/]/u.test(value))
      throw Error('Referensi tidak valid.')
    ref[key] = value
  }
  const key = required[type]
  if (key && !ref[key]) throw Error('Referensi belum lengkap.')
  if (type === 'group_join_result') {
    if (result !== 'accepted' && result !== 'rejected') throw Error('Keputusan belum lengkap.')
    return { type, ref, result }
  }
  return { type, ref }
}
/** Pengirim permintaan memicu chat_request, penerima memicu chat_request_accepted.
 * Admin/pemilik memicu group_join_result, moderator memicu sanction, host memicu
 * session_cancelled/session_updated, pembuat kartu memicu approval_pending untuk admin.
 * affinity_progress/affinity_special khusus proses tepercaya Batch 6. Rules 5.7 memvalidasi.
 * Batch atau transaksi eksternal tetap di-commit pemanggil. */
export async function notify(toUid: string, input: NotificationInput, batch?: WriteBatch | Writer) {
  await notifyMany([toUid], input, batch)
}
/** Otorisasi sama seperti notify. Maksimal 100 tujuan, tanpa duplikat. */
export async function notifyMany(
  toUids: string[],
  input: NotificationInput,
  batch?: WriteBatch | Writer,
) {
  if (toUids.length > 100) throw Error('Maksimal 100 penerima.')
  const fromUid = actor().uid
  const payload = checkedNotification(input)
  if (toUids.some((to) => !to || to.includes('/'))) throw Error('Penerima tidak valid.')
  const write = (writer: Writer) => {
    for (const to of new Set(toUids)) {
      const ref = newItem(notificationItems(to))
      writer.set(ref, { ...payload, id: ref.id, fromUid, read: false, createdAt: store.stamp() })
    }
  }
  if (batch) write(batch)
  else await store.batch(write)
}
/** Tandai notifikasi milik akun aktif tanpa mengubah isinya. */
export async function markNotificationRead(id: string) {
  if (/^(session|thread|join):/.test(id)) return markRead(`derived:${id}`)
  const ref = notificationItem(actor().uid, id)
  await store.atomic(async (tx) => {
    const item = await tx.read(ref)
    if (item && !item.read) tx.set(ref, { ...item, read: true })
  })
}
/** Ubah hanya notifikasi milik sendiri dalam kelompok tulis kecil. */
async function changeMatching(olderThan?: Timestamp) {
  const uid = actor().uid
  const matches = (await store.list(notificationItems(uid))).filter((n) =>
    olderThan ? n.read && n.createdAt.valueOf() < olderThan.valueOf() : !n.read,
  )
  for (let i = 0; i < matches.length; i += 400) {
    await store.batch((writer) => {
      for (const item of matches.slice(i, i + 400)) {
        const ref = notificationItem(uid, item.id)
        if (olderThan) writer.delete(ref)
        else writer.set(ref, { ...item, read: true })
      }
    })
  }
}
/** Tandai seluruh dokumen tersimpan dan marker sumber turunan yang ditampilkan. */
export async function markAllRead() {
  await Promise.all([changeMatching(), markRead('derived:all')])
}
/** Hapus hanya dokumen yang sudah dibaca dan lebih tua dari jumlah hari yang diberikan. */
export async function deleteMyReadNotificationsOlderThan(days: number) {
  if (!Number.isSafeInteger(days) || days < 0) throw Error('Jumlah hari tidak valid.')
  await changeMatching(Timestamp.fromMillis(now() - days * 86400000))
}
