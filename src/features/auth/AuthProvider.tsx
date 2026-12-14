import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { onSnapshot, type Unsubscribe } from 'firebase/firestore'
import { auth } from '../../lib/firebase'
import { userDoc } from '../../lib/firestore/paths'
import type { UserProfile } from '../../types'
import { AuthContext, type AuthContextValue, type LogoutOptions } from './AuthContext'
import { AUTH_PATHS, deriveAuthStatus, type AuthStatus } from './authLogic'
import { MockBadge } from './MockBadge'
import { getMockUser, isMockAuth, mockStatus } from './mockUsers'

interface AuthProviderProps {
  /** Default `<Outlet />`, supaya bisa dipasang langsung sebagai elemen root route. */
  children?: ReactNode
}

/**
 * Sumber status auth untuk seluruh aplikasi. Dipasang sebagai root route di
 * `router.tsx` (butuh konteks router untuk mengarahkan ke Masuk saat logout).
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const content = children ?? <Outlet />
  return isMockAuth ? (
    <MockAuthProvider>{content}</MockAuthProvider>
  ) : (
    <FirebaseAuthProvider>{content}</FirebaseAuthProvider>
  )
}

interface ProfileSnapshot {
  uid: string
  /** Naik saat listener dipasang ulang; snapshot lama tidak dipakai. */
  epoch: number
  profile: UserProfile | null
}

function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  /** undefined = Firebase Auth belum memberi jawaban pertama. */
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [emailVerified, setEmailVerified] = useState(false)
  const [epoch, setEpoch] = useState(0)
  const [snapshot, setSnapshot] = useState<ProfileSnapshot | null>(null)
  const profileUnsub = useRef<Unsubscribe | null>(null)

  useEffect(
    () =>
      onAuthStateChanged(auth, (next) => {
        setUser(next)
        setEmailVerified(next?.emailVerified ?? false)
      }),
    [],
  )

  const uid = user?.uid
  useEffect(() => {
    if (!uid) return
    const unsub = onSnapshot(
      userDoc(uid),
      (snap) => setSnapshot({ uid, epoch, profile: snap.exists() ? snap.data() : null }),
      (error) => {
        // Mis. ditolak rules sebelum email terverifikasi. Anggap profil belum ada
        // supaya status tidak macet di 'loading'; refreshUser() memasang ulang.
        console.error('[auth] gagal membaca profil', error)
        setSnapshot({ uid, epoch, profile: null })
      },
    )
    profileUnsub.current = unsub
    return () => {
      unsub()
      if (profileUnsub.current === unsub) profileUnsub.current = null
    }
  }, [uid, epoch])

  const profile =
    user && snapshot?.uid === user.uid && snapshot.epoch === epoch ? snapshot.profile : undefined
  const status = deriveAuthStatus({ user, emailVerified, profile })

  const refreshUser = useCallback(async () => {
    const current = auth.currentUser
    if (!current) return false
    const wasVerified = current.emailVerified
    await current.reload()
    // Token baru supaya klaim email_verified di security rules ikut berubah.
    await current.getIdToken(true)
    setEmailVerified(current.emailVerified)
    if (current.emailVerified && !wasVerified) setEpoch((e) => e + 1)
    return current.emailVerified
  }, [])

  const logout = useCallback(
    async ({ to = AUTH_PATHS.masuk }: LogoutOptions = {}) => {
      profileUnsub.current?.()
      profileUnsub.current = null
      await signOut(auth)
      navigate(to, { replace: true })
    },
    [navigate],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser: user ?? null,
      profile: profile ?? null,
      status,
      loading: status === 'loading',
      refreshUser,
      logout,
    }),
    [user, profile, status, refreshUser, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function MockAuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [mock] = useState(() => getMockUser())
  // VITE_MOCK_STATUS memilih keadaan awal mode dummy (lihat mockStatus di mockUsers.ts).
  const [initial] = useState(() => mockStatus())
  const [signedIn, setSignedIn] = useState(initial !== 'signedOut')

  const logout = useCallback(
    async ({ to = AUTH_PATHS.masuk }: LogoutOptions = {}) => {
      setSignedIn(false)
      navigate(to, { replace: true })
    },
    [navigate],
  )

  const value = useMemo<AuthContextValue>(() => {
    const status: AuthStatus = !signedIn
      ? 'signedOut'
      : initial === 'needsOnboarding' || initial === 'unverified'
        ? initial
        : 'ready'
    const firebaseUser =
      signedIn && initial === 'unverified'
        ? ({ ...mock.firebaseUser, emailVerified: false } as typeof mock.firebaseUser)
        : signedIn
          ? mock.firebaseUser
          : null
    return {
      firebaseUser,
      profile: status === 'ready' ? mock.profile : null,
      status,
      loading: false,
      refreshUser: async () => true,
      logout,
    }
  }, [mock, signedIn, initial, logout])

  return (
    <AuthContext.Provider value={value}>
      {children}
      <MockBadge label={mock.label} />
    </AuthContext.Provider>
  )
}
