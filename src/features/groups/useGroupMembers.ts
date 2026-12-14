import { useCallback } from 'react'
import { groupsService } from './service'
import type { GroupMemberDoc } from './types'
import { useWatch, type Subscribe } from './useWatch'

const EMPTY: GroupMemberDoc[] = []

export interface UseGroupMembersResult {
  /** Urut dari yang paling lama bergabung. Berisi nama, foto, peran, dan accountMode. */
  members: GroupMemberDoc[]
  loading: boolean
  error: Error | null
}

/**
 * Daftar anggota grup secara realtime. Hanya untuk anggota grup tersebut; untuk
 * non-anggota rules menolak dan `error` terisi.
 *
 * Data nama dan foto sudah disalin ke dokumen anggota, jadi tidak perlu membaca `users`.
 *
 * @param groupId `undefined` = tidak berlangganan.
 */
export function useGroupMembers(groupId: string | undefined): UseGroupMembersResult {
  const subscribe = useCallback<Subscribe<GroupMemberDoc[]>>(
    (next, onError) => groupsService.watchMembers(groupId ?? '', next, onError),
    [groupId],
  )
  const { data, loading, error } = useWatch(groupId ? subscribe : null, EMPTY)
  return { members: data, loading, error }
}
