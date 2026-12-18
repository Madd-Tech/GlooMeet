import { Timestamp } from 'firebase/firestore'
import type { Notification, Session } from '../../types'
import { chatId, notificationItem } from '../../lib/firestore/paths'
import { MOCK_ADULT_UID, MOCK_STUDENT_UID } from '../groups/mockData'
import { mockPeers } from '../directMessages/mockData'
import type { Writer } from '../messaging/store'

/** Satu contoh per jenis tersimpan, bergantian dibaca dan belum dibaca. */
export function seedNotifications(writer: Writer, base: number) {
  for (const uid of [MOCK_ADULT_UID, MOCK_STUDENT_UID]) {
    const { peers, group } = mockPeers(uid)
    const peer = peers[5].uid
    const groupId = group.id
    const examples: Pick<Notification, 'type' | 'ref' | 'result'>[] = [
      { type: 'chat_request', ref: { requestId: peers[0].uid + '_' + uid, groupId } },
      {
        type: 'chat_request_accepted',
        ref: { chatId: chatId(uid, peer), requestId: uid + '_' + peer },
      },
      { type: 'group_join_result', ref: { groupId }, result: 'accepted' },
      { type: 'sanction', ref: {} },
      { type: 'session_cancelled', ref: { sessionId: 'batal' } },
      { type: 'session_updated', ref: { sessionId: 'contoh' } },
      { type: 'approval_pending', ref: { groupId } },
      { type: 'affinity_progress', ref: { chatId: chatId(uid, peer) } },
      { type: 'affinity_special', ref: { chatId: chatId(uid, peer) } },
    ]
    examples.forEach((item, i) =>
      writer.set(notificationItem(uid, item.type), {
        ...item,
        id: item.type,
        fromUid: i ? peer : peers[0].uid,
        createdAt: Timestamp.fromMillis(base - (i + 1) * 60000),
        read: i % 2 === 1,
      }),
    )
  }
}
/** Pengingat tambahan yang mengikuti jam simulasi Batch 3. */
export function exampleSession(uid: string, base: number): Session {
  return {
    id: 'latihan-40',
    parent: { kind: 'group', id: 'g-react-dasar' },
    title: 'Latihan komponen',
    topic: 'React',
    hostId: uid,
    hostDisplayName: 'Peserta',
    startAt: Timestamp.fromMillis(base + 2400000),
    endAt: Timestamp.fromMillis(base + 6000000),
    durationMinutes: 60,
    status: 'scheduled',
    meetStatus: 'none',
    manualMarkCount: 0,
    minParticipants: 2,
    maxParticipants: 10,
    goingUids: [uid],
    notGoingUids: [],
    createdAt: Timestamp.fromMillis(base),
  }
}
