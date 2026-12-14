import { parseSavedState, type OnboardingState } from './onboardingState'

/**
 * Jawaban onboarding di sessionStorage, per uid, supaya refresh tidak
 * menghilangkannya. Dihapus setelah profil tersimpan atau akun ditolak.
 */

const key = (uid: string) => `gloomeet:onboarding:${uid}`

export function loadOnboarding(uid: string): OnboardingState | null {
  try {
    const raw = window.sessionStorage.getItem(key(uid))
    return raw ? parseSavedState(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

export function saveOnboarding(uid: string, state: OnboardingState): void {
  try {
    window.sessionStorage.setItem(key(uid), JSON.stringify(state))
  } catch {
    // sessionStorage penuh atau diblokir: jawaban tetap ada di memori.
  }
}

export function clearOnboarding(uid: string): void {
  try {
    window.sessionStorage.removeItem(key(uid))
  } catch {
    // Abaikan.
  }
}
