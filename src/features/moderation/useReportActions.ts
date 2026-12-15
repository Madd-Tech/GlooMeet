import { useCallback, useMemo } from 'react'
import type { ReportQuota } from '../../types'
import { useWatch, type Subscribe } from '../groups/useWatch'
import { ModerationError } from './moderationErrors'
import { reportsLeftToday } from './moderationRules'
import { moderationService } from './service'
import type { NewReport } from './types'
import { useModerationActor } from './useModerationActor'

export interface UseReportActionsResult {
  /**
   * Kirim laporan. Prioritas, bukti, dan kuota diurus service. Mengembalikan id laporan.
   * Melempar `ModerationError` ('quota_exceeded', 'note_too_long', 'self_target', ...).
   */
  submitReport(report: NewReport): Promise<string>
  /** Sisa laporan hari ini (maks. 10 per hari WIB). */
  reportsLeft: number
  loading: boolean
}

/** Mengirim laporan atas nama user aktif. Dipakai `ReportSheet`. */
export function useReportActions(): UseReportActionsResult {
  const actor = useModerationActor()
  const uid = actor?.uid
  const mode = actor?.mode ?? null
  const subscribe = useCallback<Subscribe<ReportQuota | null>>(
    (next, onError) => moderationService.watchReportQuota(uid ?? '', next, onError),
    [uid],
  )
  const quota = useWatch(uid ? subscribe : null, null)
  const submitReport = useCallback(
    async (report: NewReport) => {
      if (!uid) throw new ModerationError('limited_mode')
      return moderationService.submitReport({ uid, mode }, report)
    },
    [uid, mode],
  )
  return useMemo(
    () => ({
      submitReport,
      // Kuota belum terbaca (mis. rules belum ada) tidak mengunci tombol; service memeriksa ulang.
      reportsLeft: reportsLeftToday(quota.error ? null : quota.data),
      loading: quota.loading,
    }),
    [submitReport, quota.data, quota.error, quota.loading],
  )
}
