import { useEffect, useState } from 'react'
import { LoaderCircle } from 'lucide-react'

/** Jeda sebelum spinner tampil, supaya pemuatan singkat tidak membuat layar berkedip. */
const SHOW_DELAY_MS = 300

/** Layar memuat penuh: kosong selama 300 ms pertama, lalu spinner di tengah. */
export function LoadingScreen() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), SHOW_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className="flex min-h-svh flex-1 items-center justify-center bg-bg" aria-busy="true">
      {visible && (
        <div role="status" className="flex flex-col items-center gap-3 text-muted">
          <LoaderCircle className="size-8 animate-spin text-acc" aria-hidden />
          <span className="text-small">Memuat…</span>
        </div>
      )}
    </div>
  )
}
