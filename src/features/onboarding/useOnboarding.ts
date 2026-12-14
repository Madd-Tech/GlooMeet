import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { deleteCurrentUser } from '../auth/authActions'
import { HOME_PATH, readRedirectFrom } from '../auth/authLogic'
import { isMockAuth } from '../auth/mockUsers'
import { useAuth } from '../auth/useAuth'
import { createUserProfile, ProfileExistsError } from '../auth/userService'
import { MAX_INTERESTS } from './interestTags'
import { clearOnboarding, loadOnboarding, saveOnboarding } from './onboardingStorage'
import {
  buildNewProfile,
  goBack,
  goNext,
  initialOnboardingState,
  revalidateShownErrors,
  sanitizeState,
  saveErrorMessage,
  type OnboardingAnswers,
  type OnboardingErrors,
  type OnboardingState,
} from './onboardingState'

/** Tujuan pertama setelah onboarding (Jadwal + tur aplikasi), bila tidak ada tujuan asal. */
export const FIRST_RUN_PATH = '/jadwal?tur=1'

/**
 * State dan aksi layar Onboarding. Jawaban disimpan di sessionStorage per uid;
 * Firestore baru ditulis di `finish()` (langkah terakhir).
 */
export function useOnboarding() {
  const { firebaseUser, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Guard hanya membuka Onboarding untuk user yang sudah login dan terverifikasi.
  const uid = firebaseUser?.uid ?? ''
  const email = firebaseUser?.email ?? null

  // Langkah dan error disimpan bersama supaya setiap pembaruan memakai nilai terbaru
  // (klik beruntun sebelum render ulang tidak saling menimpa).
  const [view, setView] = useState<{ state: OnboardingState; errors: OnboardingErrors }>(() => ({
    state: sanitizeState(loadOnboarding(uid) ?? initialOnboardingState(), email, Date.now()),
    errors: {},
  }))
  const { state, errors } = view
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (uid) saveOnboarding(uid, state)
  }, [uid, state])

  function updateWith(makePatch: (answers: OnboardingAnswers) => Partial<OnboardingAnswers>) {
    setView((v) => {
      const answers = { ...v.state.answers, ...makePatch(v.state.answers) }
      return {
        state: { ...v.state, answers },
        errors: revalidateShownErrors(v.errors, answers, email, Date.now()),
      }
    })
  }

  function update(patch: Partial<OnboardingAnswers>) {
    updateWith(() => patch)
  }

  function toggleInterest(tag: string) {
    updateWith(({ interests }) => {
      if (interests.includes(tag)) return { interests: interests.filter((t) => t !== tag) }
      return interests.length < MAX_INTERESTS ? { interests: [...interests, tag] } : {}
    })
  }

  /** Tombol "Lanjut". Mengembalikan error (kosong bila pindah langkah). */
  function next(): OnboardingErrors {
    const result = goNext(state, email, Date.now())
    setView(result)
    return result.errors
  }

  function back() {
    setView((v) => ({ state: goBack(v.state, Date.now()), errors: {} }))
    setSaveError(null)
  }

  /** Simpan profil. Setelah tersimpan, guard mengalihkan ke tujuan asal atau Jadwal + tur. */
  async function finish() {
    if (saving || !uid || !firebaseUser) return
    setSaving(true)
    setSaveError(null)
    try {
      const profile = buildNewProfile(state.answers, { emailVerified: firebaseUser.emailVerified }, Date.now())
      // Guard Onboarding memakai state.from saat status menjadi 'ready'.
      // Beranda polos (mis. dari redirect '/') diganti Jadwal + tur untuk user baru.
      const from = readRedirectFrom(location.state)
      navigate(location.pathname, {
        replace: true,
        state: { from: from && from !== HOME_PATH ? from : FIRST_RUN_PATH },
      })
      if (isMockAuth) {
        // Mode dummy tidak punya login Firebase sungguhan: jangan menulis ke Firestore.
        throw Object.assign(new Error('Mode dummy'), { code: 'mock' })
      }
      await createUserProfile(uid, profile, email)
      clearOnboarding(uid)
    } catch (error) {
      if (error instanceof ProfileExistsError) {
        // Simpan sebelumnya ternyata berhasil; snapshot profil akan memindahkan halaman.
        clearOnboarding(uid)
        return
      }
      console.error('[onboarding] gagal menyimpan profil', error)
      setSaveError(saveErrorMessage(error))
      setSaving(false)
    }
  }

  /**
   * Usia di bawah 16: hapus akun Firebase Auth supaya akun tidak dibuat, lalu ke Masuk
   * (guard mengalihkan otomatis setelah akun terhapus). Dokumen users tidak pernah ditulis.
   */
  async function leaveRejected() {
    if (leaving) return
    setLeaving(true)
    if (uid) clearOnboarding(uid)
    if (isMockAuth) {
      await logout()
      return
    }
    try {
      await deleteCurrentUser()
    } catch (error) {
      // TODO(batch-1): bila 'auth/requires-recent-login', minta login ulang lalu hapus akun.
      // Untuk sekarang cukup keluar; akun Auth tetap ada tanpa dokumen users.
      console.warn('[onboarding] akun di bawah 16 tahun gagal dihapus, keluar saja', error)
      await logout()
    }
  }

  return {
    state,
    errors,
    saving,
    saveError,
    leaving,
    update,
    toggleInterest,
    next,
    back,
    finish,
    leaveRejected,
  }
}
