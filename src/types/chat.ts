import type { Timestamp } from 'firebase/firestore'

export type ChatRequestStatus = 'pending' | 'accepted' | 'rejected'

/** Dokumen `chatRequests/{requestId}`. Chat pribadi hanya dibuka setelah diterima. */
export interface ChatRequest {
  id: string
  fromUid: string
  toUid: string
  /** Grup tempat keduanya bertemu. Syarat: keduanya anggota grup ini. */
  originGroupId: string
  /** Alasan satu kalimat, ditampilkan ke penerima. */
  reason: string
  status: ChatRequestStatus
  createdAt: Timestamp
}

/** Dokumen `chats/{chatId}`. */
export interface Chat {
  id: string
  /** Tepat 2 uid, terurut (lihat chatId() di lib/firestore/paths). */
  participantIds: [string, string]
  lastGlooAICallAt?: Timestamp
  lastMessageAt: Timestamp
}
