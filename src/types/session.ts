import type { Timestamp } from 'firebase/firestore'

export type SessionParent = { kind: 'group'; id: string } | { kind: 'chat'; id: string }

export type MeetingLinkSource = 'google_meet' | 'manual'

export type RsvpStatus = 'going' | 'not_going'

/** Dokumen `sessions/{sessionId}`. Semua sesi belajar dilakukan online. */
export interface Session {
  id: string
  parent: SessionParent
  title: string
  startAt: Timestamp
  /** startAt ditambah durationMinutes. */
  endAt: Timestamp
  status: 'scheduled' | 'cancelled'
  topic: string
  /** 30–180 menit. */
  durationMinutes: number
  meetingLink?: string
  /** Hanya server boleh menetapkan 'google_meet'. */
  meetingLinkSource?: MeetingLinkSource
  meetStatus: 'none' | 'creating' | 'ready' | 'failed'
  /** Hanya ditulis server melalui Google Calendar milik host. */
  calendarEventId?: string
  hostId: string
  hostDisplayName: string
  /** Maksimal dua penandaan oleh host. */
  manualMarkCount: number
  announcementMessageId?: string
  /** Minimal 2. Sesi dihitung sah bila peserta hadir ≥ nilai ini. */
  minParticipants: number
  /** Tidak boleh melebihi kapasitas grup. */
  maxParticipants: number
  /** Kedua daftar saling lepas, masing-masing maksimal 100 UID. */
  goingUids: string[]
  notGoingUids: string[]
  createdAt: Timestamp
}

export type CheckInMethod = 'button' | 'manual'

/** Dokumen `sessions/{sessionId}/attendance/{uid}`. */
export interface Attendance {
  uid: string
  displayName: string
  /** Wajib serverTimestamp(), jangan waktu perangkat. */
  checkedInAt: Timestamp
  /** 'manual' = di-check-in-kan host lewat layar Check-in anggota. */
  method: CheckInMethod
  /** UID peserta lain yang dikonfirmasi oleh pemilik dokumen ini. */
  confirmedUids: string[]
  confirmedAt?: Timestamp
  topicFeedback?: 'yes' | 'no'
  /** Hanya ditulis server. Klien menghitung hasil saat membaca. */
  isValid?: boolean
}
