import { useCallback } from 'react'
import type { GroupBan, GroupNote } from '../../types'
import { groupsService } from './service'
import type { GroupJoinRequestDoc } from './types'
import { useWatch, type Subscribe } from './useWatch'

/** Hanya dipasang setelah peran admin/pemilik terkonfirmasi. */
export function useGroupSettings(id: string) {
  const note = useWatch(
    useCallback<Subscribe<GroupNote | null>>(
      (next, error) => groupsService.watchNote(id, next, error),
      [id],
    ),
    null,
  )
  const requests = useWatch(
    useCallback<Subscribe<GroupJoinRequestDoc[]>>(
      (next, error) => groupsService.watchPendingJoinRequests(id, next, error),
      [id],
    ),
    [],
  )
  const bans = useWatch(
    useCallback<Subscribe<GroupBan[]>>(
      (next, error) => groupsService.watchBans(id, next, error),
      [id],
    ),
    [],
  )
  return { note, requests, bans }
}
