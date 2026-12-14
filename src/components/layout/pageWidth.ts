import { useMatches } from 'react-router-dom'

/**
 * Lebar kolom konten di tablet/desktop (di mobile semua halaman satu kolom penuh):
 * - 'narrow': 480px di tengah, bergaris kiri-kanan. Default; cocok untuk form dan daftar.
 * - 'mid': 760px di tengah, bergaris kiri-kanan. Untuk halaman yang butuh dua kolom kecil.
 * - 'wide': selebar layar, mis. daftar + panel detail (Jelajah grup, Pesan).
 */
export type PageWidth = 'narrow' | 'mid' | 'wide'

/**
 * `handle` route untuk layout. Contoh di router.tsx:
 * `{ path: 'grup', element: <JelajahGrup />, handle: { pageWidth: 'wide' } }`
 */
export interface LayoutRouteHandle {
  pageWidth?: PageWidth
}

/** Lebar kolom dari route terdalam yang menyebutkannya. */
export function usePageWidth(): PageWidth {
  const matches = useMatches()
  for (let i = matches.length - 1; i >= 0; i--) {
    const width = (matches[i].handle as LayoutRouteHandle | undefined)?.pageWidth
    if (width) return width
  }
  return 'narrow'
}
