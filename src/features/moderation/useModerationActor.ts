import { useAuth } from '../auth'
import type { ModerationActor } from './types'

/**
 * User aktif untuk aksi moderasi. `mode` hanya terisi bila status 'ready' dan
 * onboarding selesai; selain itu aksi ditolak dengan `limited_mode`.
 */
export function useModerationActor(): ModerationActor | null {
  const { firebaseUser, profile, status } = useAuth()
  if (!firebaseUser) return null
  const ready = status === 'ready' && profile?.onboardingCompleted === true
  return { uid: firebaseUser.uid, mode: ready ? (profile?.accountMode ?? null) : null }
}
