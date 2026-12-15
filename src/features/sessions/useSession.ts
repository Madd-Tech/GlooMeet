import { useMemo } from 'react'
import { repository } from './repository'
import { useSubscription } from './useSubscription'

/** Dokumen sesi berdasarkan ID. Listener dilepas saat ID berubah atau komponen dilepas. */
export function useSession(id: string) {
  return useSubscription(useMemo(() => repository().watch(id), [id]))
}
