import type { Timestamp } from 'firebase/firestore'

/** 'student' = akun pelajar usia 16–17 tahun, 'adult' = 18 tahun ke atas. */
export type AccountMode = 'adult' | 'student'

export type EducationLevel = 'sma_smk' | 'university' | 'general'

/**
 * Jenis data yang butuh persetujuan eksplisit dari pengguna.
 * - terms, privacy: wajib ("Data akun" di onboarding).
 * - interests: minat dan jenjang untuk saran grup dan teman belajar.
 * - activity: riwayat sesi untuk dashboard dan afinitas.
 * - aiProcessing: GlooAI membaca pesan grup saat dipanggil.
 * - notifications: pengingat sesi dan pesan baru.
 * - calendarAccess: ditanyakan saat menghubungkan Google.
 * - analytics: belum dipakai.
 */
export type ConsentType =
  | 'terms'
  | 'privacy'
  | 'interests'
  | 'activity'
  | 'aiProcessing'
  | 'notifications'
  | 'calendarAccess'
  | 'analytics'

export interface ConsentRecord {
  granted: boolean
  /** Waktu persetujuan diberikan atau dicabut. */
  updatedAt: Timestamp
}

export type ParentConsentStatus = 'pending' | 'approved' | 'rejected'

/** Statistik yang boleh ditampilkan di profil publik. */
export type ProfileStatKey = 'totalSessions' | 'totalMinutes' | 'weeklyStreak' | 'topTopics'

export interface PrivacySettings {
  /** true = profil muncul di pencarian & saran teman belajar. */
  discoverable: boolean
  /** Statistik yang tampil di profil untuk orang lain. */
  visibleStats: ProfileStatKey[]
}

/** Dokumen `users/{uid}`. */
export interface UserProfile {
  /** Sama dengan id dokumen dan uid Firebase Auth. */
  uid: string
  displayName: string
  photoURL?: string
  /** Format 'YYYY-MM-DD'. Menentukan accountMode; hanya ditulis saat daftar. */
  birthDate: string
  educationLevel: EducationLevel
  /** Nama sekolah/kampus/tempat kerja. */
  institution?: string
  /** Tag minat, maksimal 5. */
  interests: string[]
  /**
   * Diturunkan dari birthDate. Klien hanya menulisnya sekali saat membuat profil
   * (security rules wajib memeriksa cocok dengan birthDate); setelah itu hanya server.
   */
  accountMode: AccountMode
  /** Cermin dari Firebase Auth, disalin saat login. */
  emailVerified: boolean
  onboardingCompleted: boolean
  consents: Partial<Record<ConsentType, ConsentRecord>>
  /** Wajib untuk akun pelajar. */
  parentEmail?: string
  /**
   * Hanya untuk akun pelajar. Klien menulis 'pending' saat membuat profil;
   * perubahan berikutnya hanya oleh server setelah orang tua merespons.
   */
  parentConsentStatus?: ParentConsentStatus
  privacy: PrivacySettings
  googleConnected: boolean
  createdAt: Timestamp
}
