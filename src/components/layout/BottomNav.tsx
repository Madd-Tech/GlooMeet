import { NavLink } from 'react-router-dom'
import { cn } from '../../lib/cn'
import { NAV_ITEMS, type NavKey } from './navItems'

export interface BottomNavProps {
  /** Angka belum dibaca per tab, mis. { pesan: 4 }. 0/undefined = tanpa lencana. */
  badges?: Partial<Record<NavKey, number>>
}

/**
 * Navigasi bawah melayang dengan 5 tab; GlooAI di tengah sebagai tombol menonjol.
 * Hanya di mobile; mulai md (tablet) diganti SideRail.
 */
export function BottomNav({ badges = {} }: BottomNavProps) {
  return (
    <nav
      aria-label="Menu utama"
      className={cn(
        'fixed inset-x-4 z-(--z-nav) mx-auto grid h-(--nav-height) md:hidden max-w-[calc(var(--content-max)-32px)] grid-cols-5 items-center',
        'bottom-[calc(var(--nav-gap)+env(safe-area-inset-bottom))] rounded-[28px] bg-surface shadow-nav',
      )}
    >
      {NAV_ITEMS.map(({ key, to, label, icon: Icon, featured }) => {
        const count = badges[key] ?? 0
        return (
          <NavLink
            key={key}
            to={to}
            className={({ isActive }) =>
              cn(
                'press relative flex min-h-14 flex-col items-center justify-center gap-[3px] rounded-tile text-micro font-medium no-underline',
                isActive ? 'font-semibold text-ink [&_svg]:text-acc' : 'text-muted',
                featured && '-mt-[26px] text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                {featured ? (
                  <span className="flex size-14 items-center justify-center rounded-pill bg-acc text-acc-ink shadow-acc ring-4 ring-surface">
                    <Icon aria-hidden className="size-7 text-acc-ink!" strokeWidth={2} />
                  </span>
                ) : (
                  <Icon aria-hidden className="size-[22px]" strokeWidth={isActive ? 2.25 : 1.75} />
                )}
                {label}
                {count > 0 && (
                  <>
                    <span
                      aria-hidden
                      className="num absolute top-1 left-1/2 ml-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-pill bg-acc px-1 text-[10.5px] font-semibold text-acc-ink ring-2 ring-surface"
                    >
                      {count > 99 ? '99+' : count}
                    </span>
                    <span className="sr-only">, {count} belum dibaca</span>
                  </>
                )}
              </>
            )}
          </NavLink>
        )
      })}
    </nav>
  )
}
