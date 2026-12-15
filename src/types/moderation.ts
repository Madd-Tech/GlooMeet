import type { Timestamp } from 'firebase/firestore'
import type { AccountMode } from './user'

export type ReportTarget =
  | { kind: 'user'; uid: string }
  | { kind: 'group'; groupId: string }
  | { kind: 'groupMessage'; groupId: string; messageId: string }
  | { kind: 'chatMessage'; chatId: string; messageId: string }

/**
 * - spam: spam atau promosi
 * - harassment: kata kasar atau pelecehan
 * - inappropriate: konten tidak pantas
 * - personal_data: membagikan data pribadi
 * - scam: penipuan
 * - student_contact: ajakan kontak pribadi ke akun pelajar (selalu prioritas 'high')
 * - other: lainnya
 */
export type ReportCategory =
  | 'spam'
  | 'harassment'
  | 'inappropriate'
  | 'personal_data'
  | 'scam'
  | 'student_contact'
  | 'other'

/**
 * 'high' bila pelapor atau terlapor akun pelajar, atau kategori 'student_contact';
 * selain itu 'normal'. 'low' belum dipakai.
 */
export type ReportPriority = 'low' | 'normal' | 'high'

/** open = Baru, in_review = Ditinjau, resolved/dismissed = Selesai. */
export type ReportStatus = 'open' | 'in_review' | 'resolved' | 'dismissed'

/** Bukti yang diisi otomatis saat melapor, agar tetap ada walau pesan dihapus. */
export interface ReportEvidence {
  /** Grup tempat kejadian (laporan pesan, grup, atau anggota dari daftar anggota). */
  groupId?: string
  messageId?: string
  /** Cuplikan teks pesan saat dilaporkan. */
  snapshotText?: string
  /** Nama terlapor saat dilaporkan (pengirim pesan atau anggota). Untuk grup: nama grup. */
  targetName?: string
  /** Waktu pesan dikirim. */
  sentAt?: Timestamp
  /** Catatan opsional dari pelapor, maks. 500 karakter. */
  note?: string
}

export type ReportActionKind = 'dismiss' | 'delete_message' | 'sanction'

/** Satu aksi moderator pada laporan. */
export interface ReportDecision {
  action: ReportActionKind
  /** Tingkat sanksi untuk action 'sanction'. */
  level?: SanctionLevel
  /** Catatan moderator. Hanya terbaca moderator. */
  reason: string
  moderatorId: string
  decidedAt: Timestamp
}

/**
 * Dokumen `reports/{reportId}`. Pelapor hanya bisa membuat (bersama `reportQuotas/{uid}`);
 * status, keputusan, dan log aksi ditulis moderator. Pelapor dan terlapor tidak bisa membaca.
 */
export interface Report {
  id: string
  reporterId: string
  /** Mode akun pelapor saat melapor. */
  reporterMode: AccountMode
  target: ReportTarget
  /** uid terlapor, bila laporan tentang orang atau pesannya. Kosong untuk laporan grup. */
  reportedUid?: string
  /** Mode akun terlapor, bila diketahui. */
  reportedMode?: AccountMode
  category: ReportCategory
  evidence: ReportEvidence
  priority: ReportPriority
  status: ReportStatus
  /** Keputusan yang menutup laporan (tolak atau sanksi). */
  decision?: ReportDecision
  /** Semua aksi moderator, urut waktu (termasuk hapus pesan). */
  actions?: ReportDecision[]
  /** Moderator yang membuka laporan pertama kali (status 'in_review'). */
  reviewerId?: string
  createdAt: Timestamp
  updatedAt?: Timestamp
}

/** Dokumen `reportQuotas/{uid}`: jumlah laporan hari ini (maks. 10 per hari WIB). */
export interface ReportQuota {
  /** 'YYYY-MM-DD' zona Asia/Jakarta (lihat `dayKey` di lib/date.ts). */
  day: string
  count: number
}

/**
 * Dokumen `blocks/{blockerUid}_{blockedUid}` (berarah, tidak diurutkan).
 * Pemblokir tidak melihat pesan dari yang diblokir, dan keduanya tidak bisa saling mengirim pesan pribadi.
 */
export interface Block {
  blockerUid: string
  blockedUid: string
  /** Salinan nama dan foto saat memblokir, untuk daftar blokir tanpa membaca `users`. */
  blockedDisplayName?: string
  blockedPhotoURL?: string
  createdAt: Timestamp
}

/** Sanksi bertingkat: Peringatan → Bisu 24 jam → Suspend 7 hari → Blokir permanen. */
export type SanctionLevel = 'warning' | 'mute_24h' | 'suspend_7d' | 'ban'

export interface SanctionEntry {
  level: SanctionLevel
  /**
   * Alasan yang boleh dibaca pengguna yang disanksi (mis. kategori laporan).
   * Catatan internal moderator disimpan di laporan, bukan di sini.
   */
  reason: string
  moderatorId: string
  /** Laporan yang menjadi dasar sanksi, bila ada. */
  reportId?: string
  createdAt: Timestamp
  /** Akhir sanksi untuk mute_24h dan suspend_7d. */
  until?: Timestamp
}

/**
 * Dokumen `sanctions/{uid}`: sanksi aktif terakhir plus riwayatnya.
 * Hanya ditulis moderator (lihat `moderators/{uid}`); pemiliknya boleh membaca.
 */
export interface Sanction {
  uid: string
  /** Sanksi terakhir yang dijatuhkan. */
  level: SanctionLevel
  /** Akhir sanksi terakhir. Kosong untuk 'warning' dan 'ban'. */
  until?: Timestamp
  /** Alasan sanksi terakhir (sama dengan entri terakhir `history`). */
  reason?: string
  history: SanctionEntry[]
  updatedAt: Timestamp
}

/** Dokumen `moderators/{uid}`. Hanya diisi manual dari Firebase Console. */
export interface Moderator {
  uid: string
  createdAt: Timestamp
}
