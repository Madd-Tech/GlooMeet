import { useCallback, useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'
/** 'system' = belum memilih, ikut prefers-color-scheme. */
export type ThemePreference = Theme | 'system'

/** Harus sama dengan kunci di skrip inline index.html. */
export const THEME_STORAGE_KEY = 'gloomeet.theme'

const media = '(prefers-color-scheme: dark)'
const listeners = new Set<() => void>()

function readPreference(): ThemePreference {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY)
    if (v === 'light' || v === 'dark') return v
  } catch {
    // localStorage bisa diblokir (mode privat, iframe). Abaikan.
  }
  return 'system'
}

function systemTheme(): Theme {
  return window.matchMedia(media).matches ? 'dark' : 'light'
}

function resolve(pref: ThemePreference): Theme {
  return pref === 'system' ? systemTheme() : pref
}

function apply() {
  document.documentElement.setAttribute('data-theme', resolve(readPreference()))
  listeners.forEach((l) => l())
}

let mediaBound = false
function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!mediaBound) {
    mediaBound = true
    window.matchMedia(media).addEventListener('change', () => {
      if (readPreference() === 'system') apply()
    })
    window.addEventListener('storage', (e) => {
      if (e.key === THEME_STORAGE_KEY) apply()
    })
  }
  return () => listeners.delete(listener)
}

function getSnapshot(): string {
  return `${readPreference()}|${document.documentElement.getAttribute('data-theme') ?? 'light'}`
}

/**
 * Tema aktif + cara menggantinya. Pilihan disimpan di localStorage;
 * selama belum memilih, tema mengikuti pengaturan perangkat.
 */
export function useTheme() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, () => 'system|light')
  const [preference, theme] = snap.split('|') as [ThemePreference, Theme]

  const setPreference = useCallback((next: ThemePreference) => {
    try {
      if (next === 'system') localStorage.removeItem(THEME_STORAGE_KEY)
      else localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // Tetap ganti tema untuk sesi ini walau tidak bisa disimpan.
      document.documentElement.setAttribute('data-theme', resolve(next))
      listeners.forEach((l) => l())
      return
    }
    apply()
  }, [])

  const toggleTheme = useCallback(() => {
    setPreference(theme === 'dark' ? 'light' : 'dark')
  }, [theme, setPreference])

  return { theme, preference, setPreference, toggleTheme }
}
