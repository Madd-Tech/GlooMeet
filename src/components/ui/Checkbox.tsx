import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'
import { cn } from '../../lib/cn'

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** Wajib dan selalu terlihat. Boleh berisi tautan (mis. Syarat & Kebijakan Privasi). */
  label: ReactNode
  /** Teks bantuan di bawah label. */
  hint?: ReactNode
  /** Pesan error. Bila diisi, checkbox ditandai aria-invalid. */
  error?: ReactNode
  /** className untuk pembungkus. */
  containerClassName?: string
}

/**
 * Checkbox native dengan label di kanan. Seluruh baris label bisa diklik dan
 * tingginya minimal 44 px.
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, hint, error, containerClassName, className, id, ...rest },
  ref,
) {
  const auto = useId()
  const fieldId = id ?? auto
  const hintId = hint ? `${fieldId}-hint` : undefined
  const errorId = error ? `${fieldId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('flex flex-col gap-1', containerClassName)}>
      <div className="flex min-h-11 items-start gap-3 py-2.5">
        <input
          ref={ref}
          id={fieldId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'mt-px size-5 shrink-0 cursor-pointer accent-acc',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
            'disabled:cursor-not-allowed',
            className,
          )}
          {...rest}
        />
        <label htmlFor={fieldId} className="cursor-pointer text-small leading-snug text-ink">
          {label}
        </label>
      </div>
      {hint && (
        <p id={hintId} className="m-0 pl-8 text-caption text-muted">
          {hint}
        </p>
      )}
      <div aria-live="polite">
        {error && (
          <p id={errorId} className="m-0 flex items-start gap-1.5 text-label font-medium text-err">
            <CircleAlert aria-hidden className="mt-px size-4 shrink-0" />
            {error}
          </p>
        )}
      </div>
    </div>
  )
})
