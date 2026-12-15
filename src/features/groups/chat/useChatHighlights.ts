import { useCallback } from 'react'
import type { AccountMode, GroupNote } from '../../../types'
import { groupsService } from '../service'
import type { MessageDoc, JoinBlockers } from '../types'
import { useWatch, type Subscribe } from '../useWatch'

export function useChatHighlights(id: string, mode: AccountMode, uid: string) {
  const note = useWatch(
    useCallback<Subscribe<GroupNote | null>>(
      (next, error) => groupsService.watchNote(id, next, error),
      [id],
    ),
    null,
  )
  const pins = useWatch(
    useCallback<Subscribe<MessageDoc[]>>(
      (next, error) => groupsService.watchPins(id, mode, next, error),
      [id, mode],
    ),
    [],
  )
  const blockers = useWatch(
    useCallback<Subscribe<JoinBlockers>>(
      (next, error) => groupsService.watchJoinBlockers(id, uid, next, error),
      [id, uid],
    ),
    null,
  )
  return {
    note: note.data,
    pins: pins.data.filter((m) => !m.deletedAt),
    error: note.error ?? pins.error,
    blockers,
  }
}
