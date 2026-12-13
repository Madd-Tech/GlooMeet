import { useContext } from 'react'
import { AuthContext, type AuthContextValue } from './AuthContext'

/**
 * Status login dan profil user yang sedang aktif.
 *
 * ```ts
 * const { status, profile, firebaseUser, loading, refreshUser, logout } = useAuth()
 * ```
 *
 * `status`:
 * - `'loading'`: Firebase Auth atau dokumen `users/{uid}` belum terbaca.
 * - `'signedOut'`: tidak ada user.
 * - `'unverified'`: user ada, email belum diverifikasi (mode terbatas, lihat `useIsLimitedMode`).
 * - `'needsOnboarding'`: email terverifikasi, tapi profil belum ada atau `onboardingCompleted` false.
 * - `'ready'`: semua lengkap. Hanya pada status ini `profile` dijamin terisi.
 *
 * Catatan:
 * - Halaman di balik `AuthGuard kind="app"` boleh menganggap status `'ready'`
 *   (atau `'unverified'` di route mode terbatas).
 * - `profile` mengikuti Firestore secara real-time (`onSnapshot`).
 * - `profile.accountMode` ditulis server dan bisa belum ada sesaat setelah daftar;
 *   pakai helper di `lib/accountRules.ts`, jangan membandingkan string sendiri.
 * - `refreshUser()` dipakai tombol "Sudah verifikasi" di Cek Email; hasilnya true bila
 *   email sudah terverifikasi.
 * - `logout()` melepas listener, keluar, lalu mengarahkan ke `/masuk`
 *   (atau ke `logout({ to: '/daftar' })`).
 * - Di mode dummy (`VITE_USE_MOCK_AUTH=true`) status langsung `'ready'` dengan user contoh.
 *
 * @throws Error bila dipakai di luar `AuthProvider`.
 */
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth() harus dipakai di dalam <AuthProvider>')
  return value
}

/**
 * true bila user sedang di mode terbatas (sudah daftar, email belum diverifikasi).
 * Di mode ini hanya Jelajah grup dan Detail grup publik yang terbuka, dan hanya baca:
 * sembunyikan tombol gabung, chat, buat sesi, dan aksi tulis lainnya.
 */
export function useIsLimitedMode(): boolean {
  return useAuth().status === 'unverified'
}
