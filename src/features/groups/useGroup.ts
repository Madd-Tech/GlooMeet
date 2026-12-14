import { useCallback } from 'react'
import { groupsService } from './service'
import type { GroupDoc } from './types'
import { useWatch, type Subscribe } from './useWatch'

export interface UseGroupResult {
  /** `null` bila grup tidak ada (atau belum dimuat; cek `loading`). */
  group: GroupDoc | null
  loading: boolean
  /** Mis. ditolak rules. */
  error: Error | null
}

/**
 * Dokumen grup secara realtime.
 *
 * ```tsx
 * const { group, loading, error } = useGroup(grupId)
 * if (loading) return <Memuat />
 * if (!group) return <GrupTidakAda />
 * ```
 *
 * Kartu grup terbaca oleh siapa pun yang boleh melihatnya (lihat `canSeeGroup`),
 * termasuk grup privat. Isi grup privat (anggota, chat) tetap butuh keanggotaan.
 *
 * @param groupId `undefined` = tidak berlangganan (mis. param route belum ada).
 */
export function useGroup(groupId: string | undefined): UseGroupResult {
  const subscribe = useCallback<Subscribe<GroupDoc | null>>(
    (next, onError) => groupsService.watchGroup(groupId ?? '', next, onError),
    [groupId],
  )
  const { data, loading, error } = useWatch(groupId ? subscribe : null, null)
  return { group: data, loading, error }
}
