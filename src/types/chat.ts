import type { Timestamp } from 'firebase/firestore'

export type ChatRequestStatus = 'pending' | 'accepted' | 'rejected'

/** Dokumen `chatRequests/{requestId}`. Chat pribadi hanya dibuka setelah diterima. */
export interface ChatRequest {
  id: string
  fromUid: string
  toUid: string
  fromDisplayName: string
  fromPhotoURL?: string
  originGroupName: string
  respondedAt?: Timestamp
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
  participantInfo: Record<string, { displayName: string; photoURL?: string }>
  originGroupId: string
  originGroupName: string
  createdFromRequestId: string
  lastMessagePreview?: string
  lastSenderId?: string
  createdAt: Timestamp
  lastGlooAICallAt?: Timestamp
  lastMessageAt: Timestamp
}

/** Kuota harian menurut kalender WIB. */
export interface ChatRequestQuota {
  day: string
  count: number
}
