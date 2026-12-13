import { createContext } from 'react'
import type { User } from 'firebase/auth'
import type { UserProfile } from '../../types'
import type { AuthStatus } from './authLogic'

export interface LogoutOptions {
  /** Tujuan setelah keluar. Default '/masuk'. */
  to?: string
}

export interface AuthContextValue {
  /** User Firebase Auth, `null` bila belum login. Di mode dummy berisi objek tiruan. */
  firebaseUser: User | null
  /** Dokumen `users/{uid}`, `null` bila belum login atau belum dibuat. */
  profile: UserProfile | null
  status: AuthStatus
  /** Sama dengan `status === 'loading'`. */
  loading: boolean
  /**
   * Muat ulang user Firebase (mis. setelah klik link verifikasi) lalu hitung ulang status.
   * Mengembalikan true bila email sudah terverifikasi.
   */
  refreshUser: () => Promise<boolean>
  /** Keluar, lepas semua listener, lalu arahkan ke Masuk (atau `options.to`). */
  logout: (options?: LogoutOptions) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
