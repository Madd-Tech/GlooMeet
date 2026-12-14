import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import { auth } from '../../lib/firebase'
import { authErrorCode } from './authErrors'
import { clearSent, cooldownKeys, markSent } from './cooldown'

/**
 * Satu-satunya tempat layar auth memanggil Firebase Auth. Error dilempar apa
 * adanya; tampilkan dengan `authErrorMessage()`.
 */

/** Email dari Firebase (verifikasi, reset password) memakai template Bahasa Indonesia. */
function setEmailLanguageToIndonesian() {
  auth.languageCode = 'id'
}

/**
 * Buat akun lalu kirim email verifikasi. Tidak membuat dokumen `users/{uid}`
 * (dibuat di akhir Onboarding, setelah usia diketahui).
 *
 * Begitu akun dibuat, status menjadi 'unverified' dan guard mengalihkan ke Cek Email,
 * jadi sisa fungsi ini bisa berjalan setelah layar Daftar ditutup. Kalau email
 * verifikasi gagal terkirim, akun tetap jadi dan tombol "Kirim ulang" di Cek Email
 * langsung aktif.
 */
export async function registerWithEmail(email: string, password: string): Promise<void> {
  const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password)
  const key = cooldownKeys.verifyEmail(user.uid)
  markSent(key)
  try {
    setEmailLanguageToIndonesian()
    await sendEmailVerification(user)
  } catch (error) {
    clearSent(key)
    console.error('[auth] email verifikasi gagal dikirim', error)
  }
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(auth, email.trim(), password)
}

/** Kirim ulang email verifikasi ke user yang sedang login. */
export async function resendVerification(): Promise<void> {
  const user = auth.currentUser
  if (!user) throw new Error('Tidak ada user yang login')
  setEmailLanguageToIndonesian()
  await sendEmailVerification(user)
}

/**
 * Kirim email reset password. Email yang tidak terdaftar diperlakukan sama
 * dengan yang terdaftar, supaya tidak membocorkan email mana yang punya akun.
 */
export async function sendResetEmail(email: string): Promise<void> {
  try {
    setEmailLanguageToIndonesian()
    await sendPasswordResetEmail(auth, email.trim())
  } catch (error) {
    if (authErrorCode(error) === 'auth/user-not-found') return
    throw error
  }
}

/**
 * Hapus akun Firebase Auth yang sedang login (dipakai saat onboarding menolak usia
 * di bawah 16). Firebase meminta login ulang bila sesi sudah lama
 * (`auth/requires-recent-login`); pemanggil menangani error itu.
 */
export async function deleteCurrentUser(): Promise<void> {
  const user = auth.currentUser
  if (!user) return
  await deleteUser(user)
}
