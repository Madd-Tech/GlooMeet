import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Nama skala kustom dari src/styles/tokens.css. Tambahkan di sini bila ada
// radius/bayangan/font/easing baru, supaya cn() tahu mana yang bertabrakan.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ['field', 'tile', 'card', 'sheet', 'pill'],
      shadow: ['soft', 'nav', 'sheet', 'pop', 'cta', 'acc', 'ticket'],
      text: ['micro', 'caption', 'label', 'small', 'body', 'lead', 'title', 'h2', 'h1', 'display'],
      font: ['sans', 'display'],
      ease: ['standard', 'emphasized'],
    },
  },
})

/**
 * Menggabungkan className. Kelas Tailwind yang bertabrakan diselesaikan
 * oleh tailwind-merge, jadi `className` dari luar menang atas default komponen:
 * cn('px-4 bg-surface', 'px-6') → 'bg-surface px-6'.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
