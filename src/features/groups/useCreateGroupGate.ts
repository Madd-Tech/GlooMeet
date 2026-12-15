import { useCallback, useMemo } from 'react'
import { useAuth } from '../auth'
import { createGroupBlock, groupViewer, type CreateBlock } from './groupRules'
import { groupsService } from './service'
import type { CreateBlockers } from './types'
import { useWatch, type Subscribe } from './useWatch'

const NO_BLOCKERS: CreateBlockers = { quota: null, sanction: null }

export interface UseCreateGroupGateResult {
  /** `null` = form boleh dipakai. Hanya bermakna setelah `loading` false. */
  block: CreateBlock | null
  loading: boolean
  error: Error | null
}

/**
 * Gerbang layar Buat Grup: mode terbatas, sanksi aktif, dan kuota 3 grup per hari.
 * Realtime, jadi kuota yang habis di tab lain ikut terkunci di sini.
 */
export function useCreateGroupGate(): UseCreateGroupGateResult {
  const { firebaseUser, profile, status } = useAuth()
  const uid = firebaseUser?.uid
  const viewer = useMemo(() => groupViewer(status, profile), [status, profile])

  const subscribe = useCallback<Subscribe<CreateBlockers>>(
    (next, onError) => groupsService.watchCreateBlockers(uid ?? '', next, onError),
    [uid],
  )
  const canWatch = Boolean(uid) && !viewer.limited
  const blockers = useWatch(canWatch ? subscribe : null, NO_BLOCKERS)

  return {
    block: createGroupBlock(viewer, blockers.data.quota, blockers.data.sanction),
    loading: blockers.loading,
    error: blockers.error,
  }
}
