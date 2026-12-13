import type { ReactNode } from 'react'
import { PageHeader, type PageHeaderProps } from '../layout'

interface AuthScreenProps {
  title: string
  /** Kalimat pembuka di bawah judul. */
  intro?: ReactNode
  back?: PageHeaderProps['back']
  backLabel?: string
  children: ReactNode
  /** Tautan di bagian bawah, mis. "Belum punya akun? Daftar". */
  footer?: ReactNode
}

/** Kerangka layar auth: header, kalimat pembuka, isi, dan tautan bawah. */
export function AuthScreen({ title, intro, back, backLabel, children, footer }: AuthScreenProps) {
  return (
    <>
      <PageHeader title={title} back={back} backLabel={backLabel} backFallback="/masuk" />
      <div className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-8">
        {intro && <p className="m-0 text-body text-muted">{intro}</p>}
        {children}
        {footer && (
          <div className="mt-auto flex flex-col items-center gap-1 pt-4 text-small text-muted">
            {footer}
          </div>
        )}
      </div>
    </>
  )
}
