import type { ReactNode } from 'react'
import { Info, LogOut, Moon, Sun } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { useTheme } from '../../hooks/useTheme'
import { cn } from '../../lib/cn'
import { Logo } from '../ui/Logo'
import { NAV_ITEMS, type NavKey } from './navItems'

export interface SideRailProps {
  /** Angka belum dibaca per tab, mis. { pesan: 4 }. 0/undefined = tanpa lencana. */
  badges?: Partial<Record<NavKey, number>>
  /** Tombol "Keluar" di bagian bawah rail. */
  onLogout?: () => void
  className?: string
}

const itemClass = cn(
  'gm-rail-item press relative flex size-12 shrink-0 items-center justify-center rounded-pill text-pill-ink no-underline opacity-80',
  'transition-[transform,background-color,opacity] duration-(--dur-base) ease-standard',
  'hover:bg-pill-ink/20 hover:opacity-100 focus-visible:outline-pill-ink',
  'aria-[current=page]:translate-x-[26px] aria-[current=page]:bg-transparent aria-[current=page]:text-acc-ink aria-[current=page]:opacity-100',
)

function Label({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>
}

/**
 * Rail navigasi tablet & desktop (≥ md): pil gelap di kiri dengan logo, 5 tab
 * utama, lalu Tentang, ganti tema, dan Keluar. Ikon saja; nama tab dibaca
 * pembaca layar dan muncul sebagai tooltip. Di mobile dipakai BottomNav.
 */
export function SideRail({ badges = {}, onLogout, className }: SideRailProps) {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === 'dark'
  const themeLabel = dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'

  return (
    <nav
      aria-label="Menu utama"
      className={cn(
        'sticky top-4 z-(--z-nav) my-4 mr-6 ml-4 h-[calc(100svh-32px)] w-(--rail-width) shrink-0 flex-col items-center gap-3.5 self-start rounded-[38px] bg-pill py-3.5 shadow-rail',
        className,
      )}
    >
      <Link
        to="/jadwal"
        className="press flex size-12 shrink-0 items-center justify-center rounded-pill bg-surface text-ink no-underline focus-visible:outline-pill-ink dark:text-acc"
      >
        <Logo withName={false} className="text-current" />
        <Label>GlooMeet, ke Jadwal</Label>
      </Link>

      <ul className="m-0 flex list-none flex-col items-center gap-2 p-0">
        {NAV_ITEMS.map(({ key, to, label, icon: Icon, featured }) => {
          const count = badges[key] ?? 0
          return (
            <li key={key}>
              <NavLink to={to} title={label} className={itemClass}>
                {({ isActive }) => (
                  <>
                    {featured ? (
                      <span className="flex size-8 items-center justify-center rounded-pill bg-acc text-acc-ink">
                        <Icon aria-hidden className="size-5" strokeWidth={2} />
                      </span>
                    ) : (
                      <Icon
                        aria-hidden
                        className="size-[22px]"
                        strokeWidth={isActive ? 2.25 : 1.75}
                      />
                    )}
                    <Label>{label}</Label>
                    {count > 0 && (
                      <>
                        <span
                          aria-hidden
                          className="num absolute top-0.5 right-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-pill bg-acc px-1 text-[10.5px] font-semibold text-acc-ink ring-2 ring-pill"
                        >
                          {count > 99 ? '99+' : count}
                        </span>
                        <span className="sr-only">, {count} belum dibaca</span>
                      </>
                    )}
                  </>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>

      <span className="flex-1" />

      <ul className="m-0 flex list-none flex-col items-center gap-1.5 border-t border-pill-ink/30 p-0 pt-2.5">
        <li>
          <NavLink to="/tentang" title="Tentang GlooMeet" className={itemClass}>
            <Info aria-hidden className="size-[22px]" strokeWidth={1.75} />
            <Label>Tentang GlooMeet</Label>
          </NavLink>
        </li>
        <li>
          <button
            type="button"
            title={themeLabel}
            onClick={toggleTheme}
            className={cn(itemClass, 'cursor-pointer border-0 bg-transparent')}
          >
            {dark ? (
              <Sun aria-hidden className="size-[22px]" strokeWidth={2} />
            ) : (
              <Moon aria-hidden className="size-[22px]" strokeWidth={2} />
            )}
            <Label>{themeLabel}</Label>
          </button>
        </li>
        {onLogout && (
          <li>
            <button
              type="button"
              title="Keluar"
              onClick={onLogout}
              className={cn(itemClass, 'cursor-pointer border-0 bg-transparent')}
            >
              <LogOut aria-hidden className="size-[22px]" strokeWidth={1.75} />
              <Label>Keluar</Label>
            </button>
          </li>
        )}
      </ul>
    </nav>
  )
}
