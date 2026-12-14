import { useEffect, useRef } from 'react'
import { ThemeToggle } from '../layout'
import { Button, Card, Logo } from '../ui'

interface RejectedScreenProps {
  leaving: boolean
  onLeave: () => void
  /** "Ubah": kembali ke isian tanggal lahir. */
  onEdit: () => void
}

/** Layar penolakan untuk usia di bawah 16 tahun. */
export function RejectedScreen({ leaving, onLeave, onEdit }: RejectedScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus(), [])

  return (
    <div className="flex flex-1 flex-col px-6 pt-4 pb-7">
      <header className="flex min-h-11 items-center justify-between">
        <Logo className="lg:invisible" />
        <ThemeToggle className="-mr-3" />
      </header>

      <div aria-hidden className="mt-6 px-2.5">
        <Card variant="ticket" className="min-h-37.5 -rotate-2 justify-center gap-2 shadow-soft">
          <span className="num font-display text-display leading-none font-medium tracking-display text-teal-ink">
            16+
          </span>
          <span className="text-label font-medium text-muted">Sampai jumpa nanti</span>
        </Card>
      </div>

      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-7.5 mb-0 font-display text-h1 font-medium tracking-display text-balance text-ink"
      >
        GlooMeet untuk usia 16 tahun ke atas
      </h1>
      <p className="mt-3 mb-0 text-body text-pretty text-muted">
        Terima kasih sudah mau belajar bareng. Untuk menjaga keamanan, GlooMeet baru bisa dipakai
        mulai usia 16 tahun.
      </p>
      <p className="mt-2 mb-0 text-body text-pretty text-muted">
        Tanggal lahir yang kamu isi tidak kami simpan, dan akun ini tidak dilanjutkan.
      </p>

      <div className="mt-auto flex flex-col gap-2 pt-8">
        <Button size="lg" fullWidth loading={leaving} onClick={onLeave}>
          Kembali ke halaman Masuk
        </Button>
        <p className="m-0 flex items-center justify-center gap-x-1 text-small text-muted">
          Salah isi tanggal lahir?
          <Button variant="link" size="sm" disabled={leaving} onClick={onEdit} aria-label="Ubah tanggal lahir">
            Ubah
          </Button>
        </p>
      </div>
    </div>
  )
}
