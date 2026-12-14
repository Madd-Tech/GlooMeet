import type { ReactNode } from 'react'
import { Mail } from 'lucide-react'
import { cn } from '../../lib/cn'
import { Card } from '../ui'

interface MailTicketProps {
  /** Baris kecil di atas, mis. "Link verifikasi". */
  label: string
  /** Email yang sudah disamarkan. */
  email: ReactNode
  /** Baris kecil di bawah, mis. "Dari GlooMeet". */
  note?: ReactNode
  /** Arah miring kartu: kiri (Cek Email) atau kanan (Lupa Password). */
  tilt?: 'left' | 'right'
}

/**
 * Kartu kertas bergambar amplop di atas layar Cek Email dan Lupa Password.
 * Dekoratif: isi yang sama selalu ada di kalimat di bawahnya.
 */
export function MailTicket({ label, email, note, tilt = 'left' }: MailTicketProps) {
  return (
    <div aria-hidden className="px-1.5 pt-1">
      <Card
        variant="ticket"
        className={cn(
          'min-h-30 justify-center gap-1.5 shadow-soft',
          tilt === 'left' ? '-rotate-[1.5deg]' : 'rotate-[1.5deg]',
        )}
      >
        <span className="flex items-center gap-2.5 text-teal-ink">
          <Mail className="size-6.5 shrink-0" />
          <span className="text-label font-semibold">{label}</span>
        </span>
        <span className="font-display text-title font-medium tracking-display break-all text-ink">
          {email}
        </span>
        {note && <span className="text-caption text-muted">{note}</span>}
      </Card>
    </div>
  )
}
