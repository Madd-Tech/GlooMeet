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
  /** 30–180 menit. */
  durationMinutes: number
  meetingLink?: string
  meetingLinkSource: MeetingLinkSource
  /** Ada jika link dibuat lewat Google Calendar milik host. */
  calendarEventId?: string
  hostId: string
  /** Minimal 2. Sesi dihitung sah bila peserta hadir ≥ nilai ini. */
  minParticipants: number
  /** Tidak boleh melebihi kapasitas grup. */
  maxParticipants: number
  /** uid → status. */
  rsvp: Record<string, RsvpStatus>
  createdAt: Timestamp
}

export type CheckInMethod = 'button' | 'manual'

/** Dokumen `sessions/{sessionId}/attendance/{uid}`. */
export interface Attendance {
  uid: string
  /** Wajib serverTimestamp(), jangan waktu perangkat. */
  checkedInAt: Timestamp
  /** 'manual' = di-check-in-kan host lewat layar Check-in anggota. */
  method: CheckInMethod
  /** uid peserta lain yang mengonfirmasi kehadiran orang ini. */
  confirmedUids: string[]
  /** Ditentukan server setelah sesi selesai; dasar statistik & afinitas. */
  isValid: boolean
}
