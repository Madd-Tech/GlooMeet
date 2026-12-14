import { useMemo } from 'react'
import { repository } from './repository'
import { useSubscription } from './useSubscription'
import { useAuth } from '../auth/useAuth'
/** Dokumen kehadiran akun yang sedang masuk. Listener dilepas saat ID berubah atau komponen dilepas. */
export function useMyAttendance(id: string) {
  const uid = useAuth().profile?.uid
  return useSubscription(useMemo(() => (uid ? repository().watchMine(id, uid) : null), [id, uid]))
}
