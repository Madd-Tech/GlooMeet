import { useCallback, useEffect, useState } from 'react'
import type { Sanction } from '../../types'
import { useAuth } from '../auth'
import { useWatch, type Subscribe } from '../groups/useWatch'
import { sanctionLimits, type SanctionLimits } from './moderationRules'
import { moderationService } from './service'

export interface UseMySanctionResult {
  /** Dokumen `sanctions/{uid}` milik user aktif, `null` bila belum pernah disanksi. */
  sanction: Sanction | null
  /** Batasan yang berlaku sekarang. Dihitung ulang otomatis saat sanksi berakhir. */
  limits: SanctionLimits
  loading: boolean
  error: Error | null
}

/**
 * Sanksi platform milik user aktif, realtime.
 *
 * ```tsx
 * const { limits } = useMySanction()
 * <Button disabled={!limits.write}>Buat sesi</Button>
 * ```
 *
 * - `limits.sendMessage / joinGroup / createGroup`: false saat bisu, suspend, atau blokir.
 * - `limits.write`: false hanya saat blokir permanen (semua aksi tulis).
 * Rules menegakkan hal yang sama di server (Prompt 2.7).
 */
export function useMySanction(): UseMySanctionResult {
  const uid = useAuth().firebaseUser?.uid
  const subscribe = useCallback<Subscribe<Sanction | null>>(
    (next, onError) => moderationService.watchSanction(uid ?? '', next, onError),
    [uid],
  )
  const { data, loading, error } = useWatch(uid ? subscribe : null, null)
  const [now, setNow] = useState(() => Date.now())
  const until = data?.until?.toMillis()
  useEffect(() => {
    if (!until) return
    // Sudah lewat → hitung ulang segera. setTimeout dibatasi ~24,8 hari; suspend maks. 7 hari.
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(0, until - Date.now() + 1))
    return () => window.clearTimeout(timer)
  }, [until])
  return {
    sanction: data,
    limits: sanctionLimits(data, now),
    loading,
    error,
  }
}
