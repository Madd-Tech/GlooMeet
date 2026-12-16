import { useMemo } from 'react'
import type { Message } from '../../types'
import { useWatch } from '../groups/useWatch'
import { threadService } from './service'
import type { Viewer } from './types'

const empty: Message[] = []
/** Induk dan pertanyaan diambil langsung dari chat grup, termasuk saat membuka tautan lama. */
export function useThreadOrigins(
  viewer: Viewer | undefined,
  group: string,
  id: string,
  question?: string,
) {
  const uid = viewer?.uid,
    mode = viewer?.mode
  const source = useMemo(
    () =>
      uid && mode && group && id
        ? threadService.watchOrigins({ uid, mode }, group, id, ...(question ? [question] : []))
        : null,
    [uid, mode, group, id, question],
  )
  const { data, loading, error } = useWatch(source, empty)
  return {
    root: data.find((m) => m.id === id),
    question: data.find((m) => m.id === question),
    loading,
    error,
  }
}
