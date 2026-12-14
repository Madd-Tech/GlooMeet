import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'
import { IconButton } from '../ui/IconButton'

/**
 * Tombol ganti mode terang/gelap (pojok kanan header). Pilihan disimpan oleh
 * useTheme; sebelum memilih, tema mengikuti perangkat.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === 'dark'
  return (
    <IconButton
      label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
      icon={dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
      onClick={toggleTheme}
      className={className}
    />
  )
}
