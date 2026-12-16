import { Timestamp } from 'firebase/firestore'
import type { Message, Thread } from '../../types'
import { createMockDataset, MOCK_ADULT_UID, MOCK_STUDENT_UID } from '../groups/mockData'
import { buildReplyUpdate, buildThreadDoc } from './threadModel'

export interface MockThread {
  thread: Thread
  replies: Message[]
}

/** Contoh utas anggota dan GlooAI untuk chat dan daftar grup. */
export function createThreadData(now: number) {
  const data = createMockDataset(now)
  const at = (minutes: number) => Timestamp.fromMillis(now - minutes * 60000)
  const groupId = 'g-react-dasar'
  const question: Message = {
    id: 'react-question',
    type: 'text',
    senderId: MOCK_STUDENT_UID,
    senderDisplayName: data.members[groupId].find((m) => m.uid === MOCK_STUDENT_UID)?.displayName,
    text: '@GlooAI Kapan kita perlu membersihkan efek React?',
    createdAt: at(85),
    audience: 'all',
  }
  const answer: Message = {
    id: 'react-answer',
    type: 'glooai',
    senderId: 'glooai',
    senderDisplayName: 'GlooAI',
    text: 'Lepaskan langganan saat komponen dilepas atau sebelum efek dijalankan ulang. Misalnya, saat kamu pindah grup, hentikan listener chat lama supaya pesan dari grup sebelumnya tidak ikut masuk. Kembalikan fungsi unsubscribe dari useEffect.',
    steps: [],
    agentRunId: 'mock-react',
    createdAt: at(84),
    audience: 'all',
  }
  const entries: MockThread[] = []
  function seed(group: string, root: Message, creator: string, lines: string[], resolved = false) {
    if (root.type !== 'text' && root.type !== 'glooai')
      throw new Error('Pesan contoh tidak sesuai.')
    const ai = root.type === 'glooai'
    let thread: Thread = {
      id: root.id,
      ...buildThreadDoc(
        {
          groupId: group,
          rootMessageId: root.id,
          rootCreatedAt: root.createdAt,
          kind: ai ? 'glooai' : 'member',
          createdBy: creator,
          audience: root.audience,
          text: root.text,
          title: ai ? 'Membersihkan efek di React' : undefined,
          contextMessageId: ai ? question.id : undefined,
        },
        { now: root.createdAt },
      ),
    }
    const members = data.members[group]
    const replies = lines.map((text, i) => {
      const sender = members[i % members.length]
      const createdAt = at(12 - i * 2)
      const reply = {
        id: root.id + '-reply-' + i,
        type: 'text' as const,
        text,
        senderId: sender.uid,
        senderDisplayName: sender.displayName,
        audience: thread.audience,
        createdAt,
      }
      thread = { ...thread, ...buildReplyUpdate(thread, reply, { now: createdAt }) }
      return reply
    })
    if (resolved) thread = { ...thread, status: 'resolved', resolvedBy: creator }
    entries.push({ thread, replies })
  }
  seed(groupId, answer, MOCK_STUDENT_UID, [
    'Misalnya listener pesan?',
    'Iya, lepas saat pindah grup.',
    'Berarti pakai fungsi unsubscribe?',
    'Betul, kembalikan dari efek.',
    'Aku coba dengan dua grup.',
  ])
  seed(
    'g-basis-data',
    data.messages['g-basis-data'].find((m) => m.id === 'g-basis-data-m07')!,
    MOCK_ADULT_UID,
    [
      'Coba cek kolom penghubung.',
      'Aku mulai dari tabel peserta.',
      'Lalu gabung dengan kelas?',
      'Iya, lewat tabel pendaftaran.',
      'Sekarang hasilnya sudah sesuai.',
    ],
  )
  seed(
    'g-utbk-saintek',
    data.messages['g-utbk-saintek'].find((m) => m.id === 'g-utbk-saintek-m09')!,
    MOCK_STUDENT_UID,
    [
      'Kita cek langkah terakhir.',
      'Hasil antara kita 21.',
      'Lalu dikalikan dua.',
      'Aku juga dapat 42.',
      'Sudah cocok, terima kasih!',
    ],
    true,
  )
  // Dua percakapan anggota agar filter bisa dicoba di grup yang sama.
  const author = data.members[groupId][1]
  function sample(id: string, text: string, minutes: number): Message {
    return {
      id,
      type: 'text',
      senderId: author.uid,
      senderDisplayName: author.displayName,
      text,
      createdAt: at(minutes),
      audience: 'all',
    }
  }
  const state = sample('react-state', 'Kapan sebaiknya state dipindah ke komponen induk?', 130)
  const key = sample('react-key', 'Kenapa key harus unik saat merender daftar?', 180)
  seed(groupId, state, author.uid, [
    'Saat beberapa komponen perlu berbagi data yang sama.',
    'Kalau hanya dipakai satu komponen, simpan di sana saja.',
  ])
  seed(
    groupId,
    key,
    author.uid,
    ['Supaya React bisa mengenali item setelah urutannya berubah.'],
    true,
  )
  return {
    entries,
    extra: new Map<string, Message>([
      [groupId + '/' + state.id, state],
      [groupId + '/' + key.id, key],
      [groupId + '/' + answer.id, answer],
      [groupId + '/' + question.id, question],
    ]),
  }
}
