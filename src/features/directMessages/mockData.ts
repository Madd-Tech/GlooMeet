import { Timestamp } from 'firebase/firestore'
import type { Chat, ChatRequest, GroupMember } from '../../types'
import { chat, chatId, chatMessage, chatRequest } from '../../lib/firestore/paths'
import { createMockDataset, MOCK_ADULT_UID, MOCK_STUDENT_UID } from '../groups/mockData'
import type { Writer } from '../messaging/store'

/** Anggota tambahan hanya untuk contoh percakapan yang sudah ada. */
export function mockPeers(uid: string) {
  const student = uid === MOCK_STUDENT_UID
  const data = createMockDataset()
  const groupId = student ? 'g-utbk-saintek' : 'g-basis-data'
  const group = data.groups.find((g) => g.id === groupId)!
  const me = data.members[groupId].find((m) => m.uid === uid)!
  const peers: GroupMember[] = data.members[groupId].filter(
    (m) => m.uid !== uid && m.accountMode === me.accountMode,
  )
  for (const name of [
    'Sora Rintik',
    'Ranu Sembada',
    'Lila Embun',
    'Banyu Renjana',
    'Senja Pijar',
    'Arka Lentera',
  ]) {
    peers.push({
      uid: uid + '-peer-' + peers.length,
      displayName: name,
      role: 'member',
      accountMode: me.accountMode,
      joinedAt: me.joinedAt,
    })
  }
  return { me, peers, group }
}
/** Tiga chat dan lima permintaan untuk setiap akun. */
export function seedMessages(writer: Writer, base: number) {
  for (const uid of [MOCK_ADULT_UID, MOCK_STUDENT_UID]) {
    const { me, peers, group } = mockPeers(uid)
    const at = (minutes: number) => Timestamp.fromMillis(base - minutes * 60000)
    const info = (m: GroupMember) => ({ displayName: m.displayName })
    function request(i: number, incoming: boolean, status: ChatRequest['status']) {
      const sender = incoming ? peers[i] : me
      const target = incoming ? me : peers[i]
      const ref = chatRequest(sender.uid, target.uid)
      writer.set(ref, {
        id: ref.id,
        fromUid: sender.uid,
        toUid: target.uid,
        fromDisplayName: sender.displayName,
        originGroupId: group.id,
        originGroupName: group.name,
        reason: 'Boleh belajar materi latihan bersama?',
        status,
        createdAt: at(status === 'pending' ? 30 + i : 3000),
        ...(status !== 'pending' ? { respondedAt: at(1800) } : {}),
      })
    }
    request(0, true, 'pending')
    request(1, true, 'pending')
    request(3, false, 'pending')
    request(4, false, 'rejected')
    request(5, false, 'accepted')
    for (const [index, peer] of peers.slice(5, 8).entries()) {
      const id = chatId(uid, peer.uid)
      const participantIds: [string, string] = uid < peer.uid ? [uid, peer.uid] : [peer.uid, uid]
      const item: Chat = {
        id,
        participantIds,
        participantInfo: { [uid]: info(me), [peer.uid]: info(peer) },
        originGroupId: group.id,
        originGroupName: group.name,
        createdFromRequestId: chatRequest(uid, peer.uid).id,
        createdAt: at(1800),
        lastMessageAt: at(1800),
      }
      const lines =
        index === 0
          ? [
              'Sudah coba latihan?',
              'Sudah sampai nomor tiga.',
              'Kita bahas langkah kedua yuk.',
              'Boleh, aku buka catatannya dulu.',
              'Aku juga punya contoh serupa.',
            ]
          : index === 2
            ? ['Ini catatan latihan kemarin.']
            : []
      lines.forEach((text, i) => {
        const sender = i % 2 ? me : peer
        const createdAt = at(20 - i)
        writer.set(chatMessage(id, 'contoh-' + i), {
          id: 'contoh-' + i,
          type: 'text',
          senderId: sender.uid,
          senderDisplayName: sender.displayName,
          text,
          audience: me.accountMode,
          createdAt,
        })
        Object.assign(item, {
          lastMessageAt: createdAt,
          lastSenderId: sender.uid,
          lastMessagePreview: text,
        })
      })
      writer.set(chat(id), item)
    }
  }
}
export const mockBlocked = (uid: string, other: string) =>
  other === uid + '-peer-7' || uid === other + '-peer-7'

/** Hanya untuk anggota tambahan pada grup contoh, tanpa mengubah dataset B. */
export function extraMember(groupId: string, uid: string) {
  const owner = [MOCK_ADULT_UID, MOCK_STUDENT_UID].find((id) => uid.startsWith(id + '-peer-'))
  if (!owner) return null
  const { group, peers } = mockPeers(owner)
  return group.id === groupId ? (peers.find((m) => m.uid === uid) ?? null) : null
}
