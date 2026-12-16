import { useCallback } from 'react'
import { useAuth } from '../../auth'
import { groupsService } from '../service'
import { useWatch, type Subscribe } from '../useWatch'
import type { GroupMemberDoc } from '../types'

/** Chat hanya memerlukan dokumen anggota sendiri, tanpa membaca permintaan bergabung. */
export function useChatAccess(id?: string) {
  const { firebaseUser, profile, status } = useAuth()
  const uid = firebaseUser?.uid
  const mode = profile?.accountMode
  const subscribe = useCallback<Subscribe<GroupMemberDoc | null>>(
    (next, error) => groupsService.watchMember(id!, uid!, next, error),
    [id, uid],
  )
  const membership = useWatch(id && uid && status === 'ready' && mode ? subscribe : null, null)
  return {
    member: membership.error ? null : membership.data,
    mode,
    uid,
    loading: membership.loading,
    error: membership.error,
  }
}
