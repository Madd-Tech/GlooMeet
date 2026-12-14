import { useCallback } from 'react'
import type { GroupRole, JoinRequestStatus } from '../../types'
import { useAuth } from '../auth'
import { groupsService } from './service'
import type { GroupJoinRequestDoc, GroupMemberDoc } from './types'
import { useWatch, type Subscribe } from './useWatch'

interface Snapshot {
  member: GroupMemberDoc | null
  request: GroupJoinRequestDoc | null
}

const NONE: Snapshot = { member: null, request: null }

export interface UseMyMembershipResult {
  isMember: boolean
  role: GroupRole | null
  /** true untuk admin dan pemilik (keduanya bisa mengelola anggota dan pengaturan). */
  isAdmin: boolean
  isOwner: boolean
  /** Status permintaan bergabung terakhir (grup privat), `null` bila belum pernah meminta. */
  joinRequestStatus: JoinRequestStatus | null
  member: GroupMemberDoc | null
  joinRequest: GroupJoinRequestDoc | null
  loading: boolean
  error: Error | null
}

/**
 * Keanggotaan user aktif di satu grup, realtime.
 *
 * ```tsx
 * const { isMember, isAdmin, joinRequestStatus, loading } = useMyMembership(grupId)
 * if (!loading && !isMember && joinRequestStatus === 'pending') return <MenungguPersetujuan />
 * ```
 *
 * Untuk izin yang lebih rinci, pakai fungsi di `groupRules.ts` dengan `role`
 * (mis. `canRemoveMember(role, target.role)`).
 *
 * @param groupId `undefined` = tidak berlangganan.
 */
export function useMyMembership(groupId: string | undefined): UseMyMembershipResult {
  const uid = useAuth().firebaseUser?.uid
  const subscribe = useCallback<Subscribe<Snapshot>>(
    (next, onError) => {
      const id = groupId ?? ''
      const me = uid ?? ''
      let member: GroupMemberDoc | null | undefined
      let request: GroupJoinRequestDoc | null | undefined
      const emit = () => {
        if (member !== undefined && request !== undefined) next({ member, request })
      }
      const stopMember = groupsService.watchMember(
        id,
        me,
        (value) => {
          member = value
          emit()
        },
        onError,
      )
      const stopRequest = groupsService.watchJoinRequest(
        id,
        me,
        (value) => {
          request = value
          emit()
        },
        onError,
      )
      return () => {
        stopMember()
        stopRequest()
      }
    },
    [groupId, uid],
  )
  const { data, loading, error } = useWatch(groupId && uid ? subscribe : null, NONE)
  const role = data.member?.role ?? null
  return {
    isMember: data.member !== null,
    role,
    isAdmin: role === 'admin' || role === 'owner',
    isOwner: role === 'owner',
    joinRequestStatus: data.request?.status ?? null,
    member: data.member,
    joinRequest: data.request,
    loading,
    error,
  }
}
