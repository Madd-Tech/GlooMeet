import { Outlet } from 'react-router-dom'
import { useAuth } from '../../features/auth'
import { cn } from '../../lib/cn'
import { BottomNav } from './BottomNav'
import { usePageWidth } from './pageWidth'
import { SideRail } from './SideRail'

/**
 * Layout halaman dengan navigasi utama, mengikuti tiga ukuran prototipe:
 * - Mobile (< md, frame 390): satu kolom maks. 480px, nav bawah melayang.
 *   Ada ruang bawah agar konten tidak tertutup nav.
 * - Tablet (md, frame 834) dan desktop (lg, frame 1440): SideRail di kiri, konten di
 *   kolom tengah. Lebarnya dipilih per route lewat `handle: { pageWidth }`
 *   (lihat `PageWidth`), default 'narrow'.
 * Padding horizontal diatur masing-masing halaman (standar: px-4).
 */
export function AppLayout() {
  const { logout } = useAuth()
  const width = usePageWidth()

  return (
    <div className="min-h-svh bg-bg text-ink md:flex">
      <SideRail className="hidden md:flex" onLogout={() => void logout()} />
      <div className="md:flex md:min-w-0 md:flex-1 md:justify-center">
        <main
          className={cn(
            'mx-auto flex w-full max-w-(--content-max) flex-col',
            'pb-[calc(var(--nav-height)+var(--nav-gap)+env(safe-area-inset-bottom)+24px)]',
            'md:mx-0 md:min-h-svh md:pb-10',
            width !== 'wide' && 'md:border-x md:border-line',
            width === 'mid' && 'md:max-w-(--content-mid)',
            width === 'wide' && 'md:max-w-none',
            width === 'workspace' && 'max-w-7xl',
            width === 'chat' && 'h-dvh min-h-0 max-w-7xl overflow-hidden md:min-h-0 md:pb-0',
          )}
        >
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
