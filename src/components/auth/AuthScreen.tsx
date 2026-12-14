import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useNavigate, type To } from 'react-router-dom'
import { ThemeToggle } from '../layout'
import { IconButton, Logo } from '../ui'
import { AuthFrame, type AuthPanel } from './AuthFrame'

interface AuthScreenProps {
  panel: AuthPanel
  title: ReactNode
  /** Kalimat pembuka di bawah judul. */
  intro?: ReactNode
  /**
   * Tombol kembali di kiri header. `true` = halaman sebelumnya (atau /masuk bila
   * dibuka langsung), path = tujuan tetap. Tanpa `back`, kiri header berisi logo.
   */
  back?: true | To
  backLabel?: string
  /** Gambar di atas judul: ilustrasi, kartu kertas, atau ikon. */
  visual?: ReactNode
  children?: ReactNode
  /** Bagian bawah layar: tautan "Belum punya akun? Daftar" atau tombol aksi. */
  footer?: ReactNode
}

/**
 * Kerangka layar auth sesuai prototipe: header (logo atau kembali + tombol
 * tema), gambar, judul besar, kalimat pembuka, isi, dan bagian bawah yang
 * menempel ke dasar layar.
 */
export function AuthScreen({
  panel,
  title,
  intro,
  back,
  backLabel = 'Kembali',
  visual,
  children,
  footer,
}: AuthScreenProps) {
  const navigate = useNavigate()

  function goBack() {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate('/masuk', { replace: true })
  }

  return (
    <AuthFrame panel={panel}>
      <div className="flex flex-1 flex-col px-6 pt-4 pb-6">
        <header className="flex min-h-11 shrink-0 items-center justify-between gap-2">
          {back === undefined ? (
            <Logo className="lg:invisible" />
          ) : back === true ? (
            <IconButton label={backLabel} icon={<ChevronLeft aria-hidden />} onClick={goBack} className="-ml-3" />
          ) : (
            <IconButton label={backLabel} icon={<ChevronLeft aria-hidden />} to={back} className="-ml-3" />
          )}
          <ThemeToggle className="-mr-3" />
        </header>

        {visual && <div className="mt-3 lg:hidden">{visual}</div>}

        <h1 className="mt-6 mb-0 font-display text-h1 font-medium tracking-display text-balance text-ink">
          {title}
        </h1>
        {intro && <p className="mt-2.5 mb-0 text-body text-pretty text-muted">{intro}</p>}

        {children && <div className="mt-6 flex flex-col gap-4">{children}</div>}

        {footer && <div className="mt-auto flex flex-col gap-2.5 pt-6">{footer}</div>}
      </div>
    </AuthFrame>
  )
}

/** Baris tautan di bawah layar, mis. "Belum punya akun? Daftar". */
export function AuthFooterLink({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 flex flex-wrap items-center justify-center gap-x-1 text-small text-muted">
      {children}
    </p>
  )
}
