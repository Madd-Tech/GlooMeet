import { useEffect, useRef } from 'react'
import { Button } from '../ui'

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
    <div className="flex flex-1 flex-col px-6 pt-10 pb-8">
      <span aria-hidden className="num font-display text-display font-medium text-ink">
        16+
      </span>
      <h1 ref={headingRef} tabIndex={-1} className="mt-6 mb-0 text-h1 font-medium leading-tight">
        GlooMeet untuk usia 16 tahun ke atas
      </h1>
      <p className="mt-3 mb-0 text-body text-muted">
        Terima kasih sudah mau belajar bareng. Untuk menjaga keamanan, GlooMeet baru bisa dipakai
        mulai usia 16 tahun.
      </p>
      <p className="mt-2 mb-0 text-body text-muted">
        Tanggal lahir yang kamu isi tidak kami simpan, dan akun ini tidak dilanjutkan.
      </p>
      <div className="mt-auto flex flex-col gap-2 pt-8">
        <Button size="lg" fullWidth loading={leaving} onClick={onLeave}>
          Kembali ke halaman Masuk
        </Button>
        <p className="m-0 flex items-center justify-center gap-1 text-small text-muted">
          Salah isi tanggal lahir?
          <Button variant="ghost" size="sm" disabled={leaving} onClick={onEdit}>
            Ubah tanggal lahir
          </Button>
        </p>
      </div>
    </div>
  )
}
