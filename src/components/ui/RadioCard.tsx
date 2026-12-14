import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

export interface RadioCardProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'children' | 'title'> {
  /** Judul pilihan, mis. "SMA/SMK". */
  title: ReactNode
  /** Keterangan kecil di bawah judul. */
  description?: ReactNode
  className?: string
}

/**
 * Kartu pilihan tunggal (radio bawaan browser yang disembunyikan secara visual).
 * Kelompokkan beberapa RadioCard dengan `name` yang sama di dalam <fieldset>
 * berjudul <legend> yang terlihat; panah atas/bawah berpindah pilihan.
 */
export const RadioCard = forwardRef<HTMLInputElement, RadioCardProps>(function RadioCard(
  { title, description, className, ...rest },
  ref,
) {
  return (
    <label
      className={cn(
        'press flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-tile border-[1.5px] border-line bg-surface-2 px-3.5 py-3 text-left text-ink',
        'has-checked:border-ink has-checked:bg-surface has-checked:ring-1 has-checked:ring-ink',
        'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
        'has-disabled:cursor-not-allowed has-disabled:opacity-60',
        className,
      )}
    >
      <input ref={ref} type="radio" className="peer sr-only" {...rest} />
      <span
        aria-hidden
        className="flex size-5.5 shrink-0 items-center justify-center rounded-full border-2 border-edge peer-checked:border-ink after:size-2.5 after:rounded-full peer-checked:after:bg-acc"
      />
      <span className="flex min-w-0 flex-col gap-px">
        <span className="text-body font-medium">{title}</span>
        {description && <span className="text-caption text-muted">{description}</span>}
      </span>
    </label>
  )
})
