import { Outlet } from 'react-router-dom'
import { cn } from '../../lib/cn'

/**
 * Layout layar penuh tanpa bottom nav: masuk/daftar, onboarding, chat pribadi,
 * pelajaran, sesi berlangsung. Halaman bebas memakai seluruh tinggi layar.
 */
export function FullScreenLayout({ wide = false }: { wide?: boolean }) {
  return (
    <div className="min-h-svh bg-bg text-ink">
      <main className={cn(
        'mx-auto flex min-h-svh w-full max-w-(--content-max) flex-col pb-[env(safe-area-inset-bottom)]',
        wide && 'lg:max-w-(--breakpoint-2xl)',
      )}>
        <Outlet />
      </main>
    </div>
  )
}
