import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useNavigate, type To } from 'react-router-dom'
import { cn } from '../../lib/cn'
import { IconButton } from '../ui/IconButton'

export interface PageHeaderProps {
  title: ReactNode
  /** Baris kecil di bawah judul, mis. tanggal hari ini. */
  subtitle?: ReactNode
  /**
   * Tombol kembali. `true` = kembali ke halaman sebelumnya (atau `backFallback`
   * bila dibuka langsung dari tautan). Isi dengan path untuk tujuan tetap.
   */
  back?: boolean | To
  /** Tujuan bila tidak ada riwayat. Default '/jadwal'. */
  backFallback?: To
  /** Label aksesibel tombol kembali, mis. "Kembali ke Jadwal". */
  backLabel?: string
  /** Slot aksi kanan (IconButton, Avatar, toggle tema). */
  actions?: ReactNode
  /** 'root' = judul besar untuk halaman tab utama, 'sub' = judul halaman turunan. */
  variant?: 'root' | 'sub'
  className?: string
}

export function PageHeader({
  title,
  subtitle,
  back,
  backFallback = '/jadwal',
  backLabel = 'Kembali',
  actions,
  variant = back ? 'sub' : 'root',
  className,
}: PageHeaderProps) {
  const navigate = useNavigate()

  function goBack() {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate(backFallback, { replace: true })
  }

  return (
    <header
      className={cn(
        'flex min-h-14 items-center gap-1.5 pt-3.5 pb-2.5',
        back ? 'pr-3 pl-1' : 'pr-3 pl-5',
        className,
      )}
    >
      {back &&
        (back === true ? (
          <IconButton label={backLabel} icon={<ChevronLeft aria-hidden />} onClick={goBack} />
        ) : (
          <IconButton label={backLabel} icon={<ChevronLeft aria-hidden />} to={back} />
        ))}
      <div className="flex min-w-0 flex-1 flex-col">
        <h1
          className={cn(
            'm-0 truncate',
            variant === 'root' ? 'text-h1 font-semibold' : 'text-h2 font-medium',
          )}
        >
          {title}
        </h1>
        {subtitle && <p className="m-0 truncate text-label font-medium text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </header>
  )
}
