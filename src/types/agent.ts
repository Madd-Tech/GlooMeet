import type { Timestamp } from 'firebase/firestore'

/** Nama tool GlooAI. Nama ini sudah ditetapkan, jangan diterjemahkan. */
export type GlooAIToolName =
  | 'bacaPesanTerakhir'
  | 'ringkasDiskusi'
  | 'jelaskanMateri'
  | 'buatKuis'
  | 'buatPolling'
  | 'cekJadwalSesi'
  | 'jadwalkanSesi'
  | 'pinCatatan'
  | 'cariGrupSerupa'
  | 'sarankanTemanBelajar'
  | 'buatCatatanSesi'

export type AgentStepStatus = 'running' | 'done' | 'failed'

/** Satu langkah yang ditampilkan di bubble GlooAI ("Membaca 20 pesan terakhir…"). */
export interface AgentStep {
  label: string
  status: AgentStepStatus
}

export type AgentContext = { kind: 'group'; id: string } | { kind: 'chat'; id: string }

export interface AgentToolCall {
  tool: GlooAIToolName
  args: Record<string, unknown>
  /** Hasil ringkas untuk log; bukan isi pesan ke pengguna. */
  result?: unknown
  /** true = tool berdampak ke orang lain dan butuh kartu persetujuan. */
  needsApproval: boolean
}

/** 'answered' = cukup menjawab, 'awaiting_approval' = menunggu kartu persetujuan. */
export type AgentDecision = 'answered' | 'awaiting_approval' | 'refused' | 'failed'

/** Dokumen `agentRuns/{runId}`. Ditulis server (Vercel Function), dibaca klien. */
export interface AgentRun {
  id: string
  context: AgentContext
  callerId: string
  /** Instruksi asli dari pengguna (setelah @GlooAI). */
  instruction: string
  steps: AgentStep[]
  toolCalls: AgentToolCall[]
  decision: AgentDecision
  error?: string
  createdAt: Timestamp
}
