import { BookOpen, Calendar, MessageCircle, Sparkles, User, type LucideIcon } from 'lucide-react'

export type NavKey = 'jadwal' | 'pesan' | 'glooai' | 'belajar' | 'profil'

export interface NavItem {
  key: NavKey
  to: string
  label: string
  icon: LucideIcon
  /** Tombol tengah yang menonjol (GlooAI). */
  featured?: boolean
}

/**
 * Lima tab utama, urutan sesuai prototipe. Dipakai BottomNav; rail/sidebar
 * tablet & desktop nanti cukup memakai daftar yang sama.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'jadwal', to: '/jadwal', label: 'Jadwal', icon: Calendar },
  { key: 'pesan', to: '/pesan', label: 'Pesan', icon: MessageCircle },
  { key: 'glooai', to: '/glooai', label: 'GlooAI', icon: Sparkles, featured: true },
  { key: 'belajar', to: '/belajar', label: 'Belajar', icon: BookOpen },
  { key: 'profil', to: '/profil', label: 'Profil', icon: User },
]
