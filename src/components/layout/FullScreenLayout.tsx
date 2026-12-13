import { Outlet } from 'react-router-dom'

/**
 * Layout layar penuh tanpa bottom nav: masuk/daftar, onboarding, chat,
 * pelajaran, sesi berlangsung. Halaman bebas memakai seluruh tinggi layar.
 */
export function FullScreenLayout() {
  return (
    <div className="min-h-svh bg-bg text-ink">
      <main className="mx-auto flex min-h-svh w-full max-w-(--content-max) flex-col pb-[env(safe-area-inset-bottom)]">
        <Outlet />
      </main>
    </div>
  )
}
