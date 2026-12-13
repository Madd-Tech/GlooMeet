import type { ReactNode } from 'react'
import { CircleAlert, CircleCheck } from 'lucide-react'
import { cn } from '../../lib/cn'

interface FormMessageProps {
  tone: 'error' | 'success'
  /** Kosong = tidak ada pesan. Pembungkus live region tetap dirender. */
  children?: ReactNode
  className?: string
}

/**
 * Pesan tingkat form (bukan per field), diumumkan pembaca layar saat muncul.
 * Saat kosong, live region tetap ada tapi keluar dari alur (tidak menambah jarak).
 */
export function FormMessage({ tone, children, className }: FormMessageProps) {
  const Icon = tone === 'error' ? CircleAlert : CircleCheck
  return (
    <div aria-live={tone === 'error' ? 'assertive' : 'polite'} className={cn('empty:absolute', className)}>
      {children && (
        <p
          className={cn(
            'm-0 flex items-start gap-2 rounded-field px-3.5 py-3 text-small font-medium',
            tone === 'error' ? 'bg-err-bg text-err' : 'bg-surface-2 text-ink',
          )}
        >
          <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{children}</span>
        </p>
      )}
    </div>
  )
}
