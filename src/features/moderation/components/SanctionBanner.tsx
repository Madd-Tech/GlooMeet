import { useState } from 'react'
import { ShieldAlert } from 'lucide-react'
import { Button } from '../../../components/ui'
import { formatJam, formatTanggal } from '../../../lib/date'
import { cn } from '../../../lib/cn'
import { useMySanction } from '../useMySanction'

const SEEN_KEY = 'gm.sanction.warningSeen'

function readSeen(): number {
  try {
    return Number(window.localStorage.getItem(SEEN_KEY) ?? 0)
  } catch {
    return 0
  }
}

export interface SanctionBannerProps {
  className?: string
}

/**
 * Banner sanksi untuk user aktif (Beranda dan Chat). Tidak tampil bila tidak ada sanksi.
 * - Peringatan: bisa ditutup dengan "Mengerti" (diingat per perangkat).
 * - Bisu/suspend: menjelaskan apa yang dibatasi dan kapan berakhir.
 * - Blokir permanen: semua aksi tulis diblokir.
 */
export function SanctionBanner({ className }: SanctionBannerProps) {
  const { sanction, limits } = useMySanction()
  const [seen, setSeen] = useState(readSeen)
  if (!sanction) return null

  const lastWarning =
    sanction.level === 'warning' ? sanction.history.at(-1)?.createdAt.toMillis() : undefined
  const reason = sanction.reason ? ` ${sanction.reason}` : ''

  let title: string
  let body: string
  if (limits.level === 'ban') {
    title = 'Akunmu diblokir permanen'
    body = `Kamu masih bisa membaca, tapi tidak bisa mengirim pesan, bergabung, membuat grup, atau aksi lain.${reason}`
  } else if (limits.level && limits.until) {
    const end = `${formatTanggal(limits.until)} pukul ${formatJam(limits.until)} WIB`
    title = limits.level === 'mute_24h' ? 'Kamu sedang dibisukan' : 'Akunmu disuspend'
    body = `Sampai ${end}, kamu tidak bisa mengirim pesan, bergabung ke grup, atau membuat grup.${reason}`
  } else if (lastWarning && lastWarning > seen) {
    title = 'Kamu mendapat peringatan dari moderator'
    body = `${sanction.reason ?? 'Melanggar pedoman komunitas.'} Pelanggaran berikutnya bisa membuat akunmu dibatasi.`
  } else {
    return null
  }

  const warning = !limits.level
  return (
    <section
      role="status"
      aria-label="Status akun"
      className={cn(
        'flex items-start gap-2 rounded-tile p-3 text-ink wrap-anywhere',
        warning ? 'bg-hl-soft' : 'bg-err-bg',
        className,
      )}
    >
      <ShieldAlert aria-hidden className={cn('mt-0.5 size-5 shrink-0', !warning && 'text-err')} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="m-0 text-body font-semibold">{title}</p>
        <p className="m-0 text-small">{body}</p>
        {/* TODO(Batch 5, A): tautan "Ajukan banding" setelah alurnya ada. */}
        {warning && lastWarning && (
          <Button
            variant="secondary"
            size="sm"
            className="mt-1 self-start"
            onClick={() => {
              try {
                window.localStorage.setItem(SEEN_KEY, String(lastWarning))
              } catch {
                // Penyimpanan diblokir: cukup sembunyikan untuk sesi ini.
              }
              setSeen(lastWarning)
            }}
          >
            Mengerti
          </Button>
        )}
      </div>
    </section>
  )
}
