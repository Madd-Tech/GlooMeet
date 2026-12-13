import type { UserProfile } from '../../types'

/** Status auth yang dibaca halaman dan guard. Lihat JSDoc `useAuth()`. */
export type AuthStatus = 'loading' | 'signedOut' | 'unverified' | 'needsOnboarding' | 'ready'

/** Beranda. Prototipe tidak punya layar "Beranda"; tab pertama adalah Jadwal. */
export const HOME_PATH = '/jadwal'

export const AUTH_PATHS = {
  masuk: '/masuk',
  daftar: '/daftar',
  cekEmail: '/cek-email',
  lupaPassword: '/lupa-password',
  onboarding: '/onboarding',
} as const

/**
 * Masukan `deriveAuthStatus`.
 * - `user`: `undefined` = Firebase Auth belum memberi jawaban pertama, `null` = tidak login.
 * - `profile`: `undefined` = snapshot `users/{uid}` belum datang, `null` = dokumen belum ada.
 */
export interface AuthSnapshot {
  user: { uid: string } | null | undefined
  emailVerified: boolean
  profile: Pick<UserProfile, 'onboardingCompleted'> | null | undefined
}

export function deriveAuthStatus({ user, emailVerified, profile }: AuthSnapshot): AuthStatus {
  if (user === undefined) return 'loading'
  if (user === null) return 'signedOut'
  if (!emailVerified) return 'unverified'
  if (profile === undefined) return 'loading'
  if (profile === null || !profile.onboardingCompleted) return 'needsOnboarding'
  return 'ready'
}

/**
 * Jenis guard per kelompok route:
 * - `guest`: Masuk, Daftar. Hanya untuk yang belum login.
 * - `verifyEmail`: Cek Email. Hanya untuk yang belum verifikasi.
 * - `onboarding`: Onboarding. Hanya untuk yang belum menyelesaikan onboarding.
 * - `app`: semua halaman aplikasi. Butuh status `ready`, kecuali route bertanda
 *   `handle: { allowLimitedMode: true }` yang juga terbuka untuk status `unverified`.
 */
export type GuardKind = 'guest' | 'verifyEmail' | 'onboarding' | 'app'

/** Isi `handle` route yang dibaca `AuthGuard`. */
export interface AuthRouteHandle {
  /** true = boleh dibuka akun yang belum verifikasi email (mode terbatas, hanya baca). */
  allowLimitedMode?: boolean
}

/** `location.state` saat guard mengalihkan: tujuan asal untuk dikembalikan setelah login. */
export interface AuthRedirectState {
  from: string
}

export type GuardDecision =
  | { type: 'loading' }
  | { type: 'allow' }
  | { type: 'redirect'; to: string; state?: AuthRedirectState }

const AUTH_PATH_SET = new Set<string>(Object.values(AUTH_PATHS))

/** Ambil `from` dari `location.state` bila aman (path internal dan bukan layar auth). */
export function readRedirectFrom(state: unknown): string | null {
  if (!state || typeof state !== 'object' || !('from' in state)) return null
  const from = (state as { from: unknown }).from
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) return null
  const pathname = from.split(/[?#]/)[0]
  return AUTH_PATH_SET.has(pathname) ? null : from
}

function isAllowed(kind: GuardKind, status: AuthStatus, limitedAllowed: boolean): boolean {
  switch (kind) {
    case 'guest':
      return status === 'signedOut'
    case 'verifyEmail':
      return status === 'unverified'
    case 'onboarding':
      return status === 'needsOnboarding'
    case 'app':
      return status === 'ready' || (status === 'unverified' && limitedAllowed)
  }
}

export interface GuardInput {
  kind: GuardKind
  status: AuthStatus
  /** Route yang cocok bertanda `allowLimitedMode`. */
  limitedAllowed: boolean
  /** Lokasi saat ini: pathname + search + hash. */
  currentPath: string
  /** `location.state` saat ini. */
  locationState: unknown
}

/**
 * Keputusan guard. Tujuan asal (`from`) dibawa melewati Masuk, Cek Email, dan
 * Onboarding, lalu dipakai saat status menjadi `ready`.
 */
export function resolveGuard({
  kind,
  status,
  limitedAllowed,
  currentPath,
  locationState,
}: GuardInput): GuardDecision {
  if (status === 'loading') return { type: 'loading' }
  if (isAllowed(kind, status, limitedAllowed)) return { type: 'allow' }

  const from = kind === 'app' ? currentPath : readRedirectFrom(locationState)

  if (status === 'ready') return { type: 'redirect', to: from ?? HOME_PATH }

  const to =
    status === 'signedOut'
      ? AUTH_PATHS.masuk
      : status === 'unverified'
        ? AUTH_PATHS.cekEmail
        : AUTH_PATHS.onboarding
  return from ? { type: 'redirect', to, state: { from } } : { type: 'redirect', to }
}
