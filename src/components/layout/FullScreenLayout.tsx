import { Outlet } from 'react-router-dom'
import { cn } from '../../lib/cn'

/**
 * Layout layar penuh tanpa bottom nav: masuk/daftar, onboarding, chat,
 * pelajaran, sesi berlangsung. Halaman bebas memakai seluruh tinggi layar.
 */
export function FullScreenLayout({ wide = false, chat = false }: { wide?: boolean; chat?: boolean }) {
  return (
    <div className="min-h-svh bg-bg text-ink">
      <main className={cn(
        'mx-auto flex min-h-svh w-full max-w-(--content-max) flex-col pb-[env(safe-area-inset-bottom)]',
        wide && 'lg:max-w-(--breakpoint-2xl)',
        chat && 'h-dvh min-h-0 md:max-w-(--content-mid) md:border-x md:border-line lg:max-w-(--breakpoint-lg)',
      )}>
        <Outlet />
      </main>
    </div>
  )
}
