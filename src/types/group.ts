import type { Timestamp } from 'firebase/firestore'
import type { EducationLevel } from './user'

export type GroupVisibility = 'public' | 'private'

/** 'mixed' = terbuka untuk semua jenjang. */
export type GroupTargetLevel = EducationLevel | 'mixed'

export type GroupRole = 'owner' | 'admin' | 'member'

/** Dokumen `groups/{groupId}`. */
export interface Group {
  id: string
  name: string
  topic: string
  targetLevel: GroupTargetLevel
  description: string
  /** private = perlu permintaan bergabung yang disetujui admin. */
  visibility: GroupVisibility
  /** true = hanya akun pelajar (16–17 th) yang bisa bergabung. */
  studentOnly: boolean
  /** Jumlah anggota maksimal, 2–100. */
  capacity: number
  ownerId: string
  /** Dihitung server (Cloud Function/transaksi), jangan ditulis klien. */
  memberCount: number
  /** Catatan tersemat grup, maksimal ±500 kata. Ditulis admin atau GlooAI (pinCatatan) setelah disetujui. */
  groupNote?: string
  /** Untuk batas pemanggilan GlooAI per grup. Ditulis server. */
  lastGlooAICallAt?: Timestamp
  lastActivityAt: Timestamp
  createdAt: Timestamp
}

/** Dokumen `groups/{groupId}/members/{uid}`. */
export interface GroupMember {
  uid: string
  role: GroupRole
  joinedAt: Timestamp
}

export type JoinRequestStatus = 'pending' | 'approved' | 'rejected'

/** Dokumen `groups/{groupId}/joinRequests/{uid}`. */
export interface GroupJoinRequest {
  uid: string
  /** Pesan singkat opsional dari pemohon. */
  message?: string
  status: JoinRequestStatus
  /** uid admin yang memutuskan. */
  decidedBy?: string
  createdAt: Timestamp
  decidedAt?: Timestamp
}
