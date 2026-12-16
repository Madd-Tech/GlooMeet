import type { Timestamp } from 'firebase/firestore'
import type { AccountMode, EducationLevel } from './user'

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
  /**
   * Jumlah anggota. Tidak ada Cloud Functions, jadi field ini hanya diubah lewat
   * transaksi join/leave/keluarkan di `src/features/groups` (dan divalidasi rules).
   * Jangan menulisnya dari tempat lain.
   */
  memberCount: number
  /**
   * @deprecated Pakai dokumen terpisah `groups/{groupId}/meta/note` (`GroupNote`,
   * `groupNoteDoc(groupId)`) supaya catatan grup privat tidak terbaca non-anggota.
   */
  groupNote?: string
  /** Untuk batas pemanggilan GlooAI per grup. Ditulis server. */
  lastGlooAICallAt?: Timestamp
  lastActivityAt: Timestamp
  createdAt: Timestamp
}

/**
 * Dokumen `groups/{groupId}/members/{uid}`.
 * `displayName`, `photoURL`, dan `accountMode` disalin dari profil saat bergabung,
 * supaya chat dan daftar anggota tidak perlu membaca koleksi `users`.
 */
export interface GroupMember {
  uid: string
  role: GroupRole
  displayName: string
  photoURL?: string
  accountMode: AccountMode
  joinedAt: Timestamp
}

/**
 * Dokumen `groups/{groupId}/meta/note`: catatan tersemat grup, maksimal ±500 kata.
 * Hanya terbaca anggota. Ditulis admin atau GlooAI (pinCatatan) setelah disetujui.
 */
export interface GroupNote {
  text: string
  /** uid penulis terakhir, atau 'glooai'. */
  updatedBy: string
  updatedAt: Timestamp
}

/**
 * Dokumen `groups/{groupId}/meta/memberChange`: anggota yang terakhir bergabung atau keluar.
 * Ditulis di batch yang sama dengan perubahan `memberCount`, supaya rules bisa memastikan
 * jumlah anggota hanya berubah bersama dokumen anggotanya. Hanya terbaca anggota.
 */
export interface GroupMemberChange {
  uid: string
  at: Timestamp
}

/** Dokumen `groups/{groupId}/bans/{uid}`: user yang dikeluarkan dan tidak boleh bergabung lagi. */
export interface GroupBan {
  uid: string
  /** Salinan identitas sebelum anggota dikeluarkan. Data lama bisa belum memilikinya. */
  displayName?: string
  photoURL?: string
  /** uid admin/pemilik yang mengeluarkan. */
  bannedBy: string
  reason?: string
  createdAt: Timestamp
}

/**
 * Dokumen `groupCreateQuotas/{uid}`: jumlah grup yang dibuat user pada satu hari
 * kalender WIB. Diperbarui dalam transaksi yang sama dengan pembuatan grup.
 */
export interface GroupCreateQuota {
  /** 'YYYY-MM-DD' zona Asia/Jakarta (lihat `dayKey` di lib/date.ts). */
  day: string
  count: number
}

export type JoinRequestStatus = 'pending' | 'approved' | 'rejected'

/**
 * Dokumen `groups/{groupId}/joinRequests/{uid}`.
 * `displayName`, `photoURL`, dan `accountMode` disalin dari profil pemohon, supaya admin
 * bisa menilai permintaan dan menulis dokumen anggota tanpa membaca koleksi `users`.
 */
export interface GroupJoinRequest {
  uid: string
  displayName: string
  photoURL?: string
  accountMode: AccountMode
  /** Pesan singkat opsional dari pemohon. */
  message?: string
  status: JoinRequestStatus
  /** uid admin yang memutuskan. */
  decidedBy?: string
  createdAt: Timestamp
  decidedAt?: Timestamp
}
