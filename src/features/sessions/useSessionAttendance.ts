import { useMemo } from 'react'
import { repository } from './repository'
import { useSubscription } from './useSubscription'

/** Daftar kehadiran semua peserta sesi. Listener dilepas saat ID berubah atau komponen dilepas. */
export function useSessionAttendance(id: string) {
  return useSubscription(useMemo(() => repository().watchAttendance(id), [id]))
}
