import { forwardRef, useId, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

export interface SwitchProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'children' | 'role'> {
  checked: boolean
  onCheckedChange?: (checked: boolean) => void
  /** Wajib dan selalu terlihat. */
  label: ReactNode
  /** Penjelasan satu kalimat di bawah label. */
  description?: ReactNode
  /** className untuk pembungkus baris. */
  containerClassName?: string
}

/**
 * Sakelar nyala/mati (role="switch") dengan label dan penjelasan di kiri.
 * Untuk pilihan yang langsung berlaku, mis. persetujuan data atau notifikasi.
 */
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  { checked, onCheckedChange, label, description, containerClassName, className, id, disabled, ...rest },
  ref,
) {
  const auto = useId()
  const baseId = id ?? auto
  const labelId = `${baseId}-label`
  const descId = description ? `${baseId}-desc` : undefined

  return (
    <div className={cn('flex min-h-11 items-center gap-3', containerClassName)}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span id={labelId} className="text-body font-medium text-ink">
          {label}
        </span>
        {description && (
          <span id={descId} className="text-caption text-muted">
            {description}
          </span>
        )}
      </div>
      <button
        ref={ref}
        id={baseId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={descId}
        disabled={disabled}
        onClick={() => onCheckedChange?.(!checked)}
        className={cn(
          'group relative flex h-11 w-13 shrink-0 cursor-pointer items-center disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
        {...rest}
      >
        <span
          aria-hidden
          className={cn(
            'absolute inset-x-0 h-7 rounded-pill transition-colors duration-(--dur-fast) ease-standard',
            checked ? 'bg-pill' : 'bg-track ring-[1.5px] ring-edge ring-inset',
          )}
        />
        <span
          aria-hidden
          className={cn(
            'absolute left-1 size-5 rounded-pill transition-transform duration-(--dur-fast) ease-standard',
            checked ? 'translate-x-6 bg-pill-ink' : 'bg-muted',
          )}
        />
      </button>
    </div>
  )
})
