import { Outlet } from 'react-router-dom'
import { BottomNav } from './BottomNav'

/**
 * Layout halaman dengan bottom nav. Lebar konten dibatasi (mobile-first) dan
 * diberi ruang bawah agar tidak tertutup nav. Padding horizontal diatur
 * masing-masing halaman (standar: px-4).
 */
export function AppLayout() {
  return (
    <div className="min-h-svh bg-bg text-ink">
      <main className="mx-auto flex w-full max-w-(--content-max) flex-col pb-[calc(var(--nav-height)+var(--nav-gap)+env(safe-area-inset-bottom)+24px)]">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
