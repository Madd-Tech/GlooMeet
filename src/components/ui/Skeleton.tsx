import { cn } from '../../lib/cn'

export interface SkeletonProps {
  /** Ukuran dan bentuk lewat kelas, mis. `h-4 w-32` atau `size-12 rounded-tile`. */
  className?: string
}

/**
 * Kotak abu-abu berdenyut pengganti konten yang sedang dimuat. Dekoratif:
 * bungkus sekumpulan skeleton dengan elemen ber-`aria-busy` dan teks sr-only
 * "Memuat …" supaya pembaca layar tahu konten sedang dimuat.
 * Denyutnya mati saat prefers-reduced-motion (aturan global).
 */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <span aria-hidden className={cn('block h-4 animate-pulse rounded-field bg-track', className)} />
  )
}
