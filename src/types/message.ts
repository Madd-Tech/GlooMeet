import type { Timestamp } from 'firebase/firestore'
import type { AgentStep, GlooAIToolName } from './agent'

/** uid pengirim, atau 'glooai' untuk pesan dari asisten. */
export type SenderId = string

/**
 * Siapa yang boleh melihat pesan. 'adult' / 'student' dipakai di grup campuran
 * agar konten tertentu hanya tampil ke satu kelompok umur.
 */
export type MessageAudience = 'all' | 'adult' | 'student'

interface MessageBase {
  id: string
  senderId: SenderId
  /** Salinan data anggota saat mengirim, untuk pesan setelah pengirim keluar. */
  senderDisplayName?: string
  senderPhotoURL?: string
  createdAt: Timestamp
  replyToId?: string
  audience: MessageAudience
  /** Diisi saat pesan dihapus admin/moderator (soft delete). Isi pesan disembunyikan di UI. */
  deletedAt?: Timestamp
  /** uid yang menghapus. */
  deletedBy?: string
  /** Siapa yang menghapus: admin/pemilik grup, atau moderator platform. Kosong = admin. */
  deletedByRole?: 'admin' | 'moderator'
  /** true = disematkan di atas chat. Diubah admin/pemilik. */
  pinned?: boolean
}

export interface TextMessage extends MessageBase {
  type: 'text'
  text: string
  /** uid yang di-mention, termasuk 'glooai'. */
  mentions?: string[]
}

export interface PollOption {
  id: string
  label: string
}

export interface PollMessage extends MessageBase {
  type: 'poll'
  question: string
  options: PollOption[]
  /** uid → id opsi yang dipilih. */
  votes: Record<string, string>
  multiple?: boolean
  closesAt?: Timestamp
}

export interface QuizQuestion {
  question: string
  choices: string[]
  /** Indeks jawaban benar pada choices. */
  answerIndex: number
  explanation?: string
}

export interface QuizMessage extends MessageBase {
  type: 'quiz'
  title: string
  questions: QuizQuestion[]
  /** uid → jumlah jawaban benar. */
  scores?: Record<string, number>
}

export type ApprovalStatus = 'pending' | 'approved' | 'edited' | 'cancelled'

/** Kartu persetujuan GlooAI (Setujui / Ubah / Batal). */
export interface ApprovalMessage extends MessageBase {
  type: 'approval'
  tool: GlooAIToolName
  payload: Record<string, unknown>
  /** 'caller' = yang memanggil GlooAI, 'admin' = admin/owner grup. */
  approverRole: 'caller' | 'admin'
  status: ApprovalStatus
  agentRunId: string
  /** uid yang memutuskan. */
  decidedBy?: string
  decidedAt?: Timestamp
}

export type MeetupResponse = 'going' | 'cant'

/** Usulan ketemuan tatap muka. Tidak dihitung ke dashboard dan afinitas. */
export interface MeetupMessage extends MessageBase {
  type: 'meetup'
  placeName: string
  area?: string
  proposedAt?: Timestamp
  note?: string
  /** uid → jawaban. */
  responses: Record<string, MeetupResponse>
}

/** Kartu pengumuman sesi belajar online. */
export interface SessionMessage extends MessageBase {
  type: 'session'
  sessionId: string
}

/** Jawaban GlooAI beserta langkah agen yang dijalankan. */
export interface GlooAIMessage extends MessageBase {
  type: 'glooai'
  senderId: 'glooai'
  text: string
  agentRunId: string
  steps: AgentStep[]
}

export type Message =
  | TextMessage
  | PollMessage
  | QuizMessage
  | ApprovalMessage
  | MeetupMessage
  | SessionMessage
  | GlooAIMessage

export type MessageType = Message['type']
