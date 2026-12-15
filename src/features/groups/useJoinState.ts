import { useCallback, useMemo } from 'react'
import { useAuth } from '../auth'
import { canSeeGroup, groupViewer } from './groupRules'
import { joinAction, type JoinAction } from './joinState'
import { groupsService } from './service'
import type { GroupDoc, JoinBlockers } from './types'
import { useGroup } from './useGroup'
import { useMyMembership, type UseMyMembershipResult } from './useMyMembership'
import { useWatch, type Subscribe } from './useWatch'

const NO_BLOCKERS: JoinBlockers = { isBanned: false, sanction: null }

export interface UseJoinStateResult {
  /** `null` bila tidak ditemukan atau user tidak boleh melihatnya (tampilkan "Grup tidak tersedia"). */
  group: GroupDoc | null
  /** Keadaan tombol aksi utama. `null` selama memuat atau bila grup tidak tersedia. */
  action: JoinAction | null
  membership: UseMyMembershipResult
  loading: boolean
  error: Error | null
}

/**
 * Semua yang dibutuhkan Detail Grup: grup (realtime), keanggotaan, ban, sanksi,
 * dan keadaan tombol bergabung dari `canJoinGroup()`.
 *
 * ```tsx
 * const { group, action, membership, loading } = useJoinState(grupId)
 * if (!loading && !group) return <GrupTidakTersedia />
 * ```
 */
export function useJoinState(groupId: string | undefined): UseJoinStateResult {
  const { firebaseUser, profile, status } = useAuth()
  const uid = firebaseUser?.uid
  const viewer = useMemo(() => groupViewer(status, profile), [status, profile])

  const groupResult = useGroup(groupId)
  const membership = useMyMembership(groupId)

  const subscribeBlockers = useCallback<Subscribe<JoinBlockers>>(
    (next, onError) => groupsService.watchJoinBlockers(groupId ?? '', uid ?? '', next, onError),
    [groupId, uid],
  )
  const blockers = useWatch(groupId && uid ? subscribeBlockers : null, NO_BLOCKERS)

  const loading = groupResult.loading || membership.loading || blockers.loading
  const raw = groupResult.group
  // Anggota tetap melihat grupnya walau aturan visibilitas berubah (mis. akun berganti mode).
  const group = raw && (membership.isMember || canSeeGroup(viewer, raw)) ? raw : null

  const action =
    loading || !group
      ? null
      : joinAction(viewer, group, {
          isMember: membership.isMember,
          joinRequestStatus: membership.joinRequestStatus,
          isBanned: blockers.data.isBanned,
          sanction: blockers.data.sanction,
        })

  return {
    group,
    action,
    membership,
    loading,
    error: groupResult.error ?? membership.error ?? blockers.error,
  }
}
