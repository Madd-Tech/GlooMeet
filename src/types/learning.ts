import type { Timestamp } from 'firebase/firestore'
import type { QuizQuestion } from './message'

// Bentuk awal. Boleh disesuaikan pemilik Batch 6 (Belajar).

export interface LearningPath {
  id: string
  title: string
  topic: string
  description: string
  /** Saran ritme, mis. '±1 jam per hari'. */
  pace?: string
  unitIds: string[]
  createdAt: Timestamp
}

export interface LearningUnit {
  id: string
  pathId: string
  title: string
  order: number
  lessonIds: string[]
}

export interface SummaryPoint {
  /** Detik di video tempat poin ini dibahas. */
  atSeconds: number
  text: string
}

export interface Lesson {
  id: string
  unitId: string
  title: string
  /** Tujuan belajar satu kalimat. */
  goal: string
  youtubeVideoId: string
  channelTitle: string
  durationMinutes: number
  summary: SummaryPoint[]
  quiz: QuizQuestion[]
}

/** Dokumen `users/{uid}/lessonProgress/{lessonId}`. */
export interface LessonProgress {
  lessonId: string
  pathId: string
  completed: boolean
  /** Jumlah jawaban benar pada kuis terakhir. */
  quizScore?: number
  /** Posisi terakhir video, untuk melanjutkan. */
  lastPositionSeconds?: number
  completedAt?: Timestamp
  updatedAt: Timestamp
}
