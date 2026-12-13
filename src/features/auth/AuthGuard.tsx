import { Navigate, Outlet, useLocation, useMatches } from 'react-router-dom'
import { resolveGuard, type AuthRouteHandle, type GuardKind } from './authLogic'
import { LoadingScreen } from './LoadingScreen'
import { useAuth } from './useAuth'

/**
 * Layout route yang menjaga sekelompok route berdasarkan status auth.
 * Aturan lengkap ada di `resolveGuard` (`authLogic.ts`).
 *
 * @example
 * { element: <AuthGuard kind="app" />, children: [...] }
 * // Route di dalamnya yang boleh dibuka mode terbatas:
 * { path: 'grup', element: <JelajahGrup />, handle: { allowLimitedMode: true } }
 */
export function AuthGuard({ kind }: { kind: GuardKind }) {
  const { status } = useAuth()
  const location = useLocation()
  const matches = useMatches()
  const limitedAllowed = matches.some(
    (m) => (m.handle as AuthRouteHandle | undefined)?.allowLimitedMode === true,
  )

  const decision = resolveGuard({
    kind,
    status,
    limitedAllowed,
    currentPath: location.pathname + location.search + location.hash,
    locationState: location.state,
  })

  if (decision.type === 'loading') return <LoadingScreen />
  if (decision.type === 'redirect') {
    return <Navigate to={decision.to} replace state={decision.state} />
  }
  return <Outlet />
}
