import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Sanction } from '../../types'
import { useAuth } from '../auth'
import type { MessageDoc } from '../groups/types'
import { useWatch, type Subscribe } from '../groups/useWatch'
import { ModerationError } from './moderationErrors'
import { QUEUE_STATUSES, sortReportQueue, type QueueFilter } from './moderationRules'
import { moderationService } from './service'
import type { ModeratorDecision, ReportDoc } from './types'

export interface UseIsModeratorResult {
  isModerator: boolean
  loading: boolean
}

/**
 * true bila user aktif punya dokumen `moderators/{uid}`. Gagal membaca (mis. rules
 * menolak) dianggap bukan moderator, supaya halaman moderator tetap tertutup.
 */
export function useIsModerator(): UseIsModeratorResult {
  const uid = useAuth().firebaseUser?.uid
  const subscribe = useCallback<Subscribe<boolean>>(
    (next, onError) => moderationService.watchIsModerator(uid ?? '', next, onError),
    [uid],
  )
  const { data, loading, error } = useWatch(uid ? subscribe : null, false)
  return { isModerator: !error && data, loading }
}

const NO_REPORTS: ReportDoc[] = []

/** Antrean laporan per filter (Baru, Ditinjau, Selesai), urut prioritas lalu terbaru. */
export function useReportQueue(filter: QueueFilter, enabled = true) {
  const subscribe = useCallback<Subscribe<ReportDoc[]>>(
    (next, onError) => moderationService.watchQueue(QUEUE_STATUSES[filter], next, onError),
    [filter],
  )
  const { data, loading, error } = useWatch(enabled ? subscribe : null, NO_REPORTS)
  const reports = useMemo(() => sortReportQueue(data), [data])
  return { reports, loading, error }
}

/** Satu laporan, realtime. */
export function useReport(reportId: string | undefined, enabled = true) {
  const subscribe = useCallback<Subscribe<ReportDoc | null>>(
    (next, onError) => moderationService.watchReport(reportId ?? '', next, onError),
    [reportId],
  )
  const { data, loading, error } = useWatch(reportId && enabled ? subscribe : null, null)
  return { report: data, loading, error }
}

/** Riwayat sanksi dan laporan lain tentang terlapor (untuk "Tentang terlapor"). */
export function useReportedUser(uid: string | undefined) {
  const sanctionSub = useCallback<Subscribe<Sanction | null>>(
    (next, onError) => moderationService.watchSanction(uid ?? '', next, onError),
    [uid],
  )
  const reportsSub = useCallback<Subscribe<ReportDoc[]>>(
    (next, onError) => moderationService.watchReportsAbout(uid ?? '', next, onError),
    [uid],
  )
  const sanction = useWatch(uid ? sanctionSub : null, null)
  const reports = useWatch(uid ? reportsSub : null, NO_REPORTS)
  return {
    sanction: sanction.data,
    reports: reports.data,
    loading: sanction.loading || reports.loading,
    error: sanction.error ?? reports.error,
  }
}

interface ContextState {
  key: string
  messages: MessageDoc[]
  error: Error | null
}

/** Konteks 5 pesan di sekitar pesan yang dilaporkan (dibaca sekali). */
export function useMessageContext(groupId: string | undefined, messageId: string | undefined) {
  const key = groupId && messageId ? `${groupId}/${messageId}` : ''
  const [state, setState] = useState<ContextState | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!groupId || !messageId) return
    let active = true
    moderationService.getMessageContext(groupId, messageId).then(
      (messages) => active && setState({ key, messages, error: null }),
      (error: Error) => active && setState({ key, messages: [], error }),
    )
    return () => {
      active = false
    }
  }, [groupId, messageId, key, attempt])
  const current = state && state.key === key ? state : null
  return {
    messages: current?.messages ?? [],
    loading: !!key && !current,
    error: current?.error ?? null,
    retry: () => {
      setState(null)
      setAttempt((n) => n + 1)
    },
  }
}

export interface ModeratorActions {
  markInReview(reportId: string): Promise<void>
  /** Tolak laporan, hapus pesan, atau jatuhkan sanksi. Semua dicatat di laporan. */
  decide(reportId: string, decision: ModeratorDecision): Promise<void>
}

/** Aksi moderator atas nama user aktif. Service memeriksa ulang `moderators/{uid}`. */
export function useModeratorActions(): ModeratorActions {
  const uid = useAuth().firebaseUser?.uid
  return useMemo(() => {
    const me = () => {
      if (!uid) throw new ModerationError('forbidden')
      return uid
    }
    return {
      markInReview: async (reportId) => moderationService.markInReview(me(), reportId),
      decide: async (reportId, decision) => moderationService.decide(me(), reportId, decision),
    }
  }, [uid])
}
