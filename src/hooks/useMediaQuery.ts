import { useCallback, useSyncExternalStore } from 'react'

/** Media query ukuran layar, sama dengan breakpoint Tailwind. */
export const MEDIA = {
  /** Tablet ke atas (≥ 768px): rail navigasi, tata letak daftar + detail. */
  tablet: '(min-width: 48rem)',
  /** Desktop (≥ 1024px). */
  desktop: '(min-width: 64rem)',
} as const

/**
 * true bila media query cocok, dan ikut berubah saat ukuran layar berubah.
 * Pakai hanya bila struktur komponen berbeda (mis. detail di panel kanan vs halaman
 * sendiri). Untuk beda gaya saja, cukup kelas responsif Tailwind (`md:`, `lg:`).
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}
