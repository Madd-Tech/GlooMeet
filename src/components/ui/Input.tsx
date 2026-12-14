import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { ChevronDown, CircleAlert, Eye, EyeOff } from 'lucide-react'
import { cn } from '../../lib/cn'

interface FieldProps {
  /** Wajib dan selalu terlihat. Placeholder bukan pengganti label. */
  label: string
  /** Teks bantuan di bawah field. */
  hint?: ReactNode
  /** Pesan error. Bila diisi, field ditandai aria-invalid. */
  error?: ReactNode
  /** Tambahan "(opsional)" di label. */
  optional?: boolean
  /** className untuk pembungkus (label + field + pesan). */
  containerClassName?: string
}

const fieldClass =
  'w-full min-w-0 rounded-field border-[1.5px] border-edge bg-surface text-body text-ink placeholder:text-muted placeholder:opacity-100 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus ' +
  'aria-invalid:border-err disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-muted'

function useFieldIds(id: string | undefined, hint: ReactNode, error: ReactNode) {
  const auto = useId()
  const fieldId = id ?? auto
  const hintId = hint ? `${fieldId}-hint` : undefined
  const errorId = error ? `${fieldId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  return { fieldId, hintId, errorId, describedBy }
}

function FieldShell({
  fieldId,
  hintId,
  errorId,
  label,
  hint,
  error,
  optional,
  labelHidden,
  className,
  children,
}: Omit<FieldProps, 'containerClassName'> & {
  labelHidden?: boolean
  fieldId: string
  hintId?: string
  errorId?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={fieldId} className={cn('text-label font-medium text-ink', labelHidden && 'sr-only')}>
        {label}
        {optional && <span className="font-normal text-muted"> (opsional)</span>}
      </label>
      {children}
      {hint && (
        <p id={hintId} className="m-0 text-caption text-muted">
          {hint}
        </p>
      )}
      {/* Selalu ada di DOM agar pembaca layar mengumumkan error yang muncul. */}
      <div aria-live="polite" className="empty:-mt-1.5">
        {error && (
          <p id={errorId} className="m-0 flex items-start gap-1.5 text-label font-medium text-err">
            <CircleAlert aria-hidden className="mt-px size-4 shrink-0" />
            {error}
          </p>
        )}
      </div>
    </div>
  )
}

export type InputProps = FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>

/**
 * Field teks satu baris. Dengan type="password" otomatis ada tombol
 * tampil/sembunyikan kata sandi.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, optional, containerClassName, className, id, type = 'text', ...rest },
  ref,
) {
  const { fieldId, hintId, errorId, describedBy } = useFieldIds(id, hint, error)
  const [reveal, setReveal] = useState(false)
  const isPassword = type === 'password'

  return (
    <FieldShell
      fieldId={fieldId}
      hintId={hintId}
      errorId={errorId}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={containerClassName}
    >
      <div className="relative flex">
        <input
          ref={ref}
          id={fieldId}
          type={isPassword && reveal ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(fieldClass, 'h-[50px] px-3.5', isPassword && 'pr-13', className)}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            aria-pressed={reveal}
            aria-label="Tampilkan kata sandi"
            title={reveal ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            onClick={() => setReveal((r) => !r)}
            disabled={rest.disabled}
            className="absolute top-[3px] right-[3px] flex size-11 items-center justify-center rounded-[12px] text-muted cursor-pointer hover:text-ink"
          >
            {reveal ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
          </button>
        )}
      </div>
    </FieldShell>
  )
})

export type TextareaProps = FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>

/** Field teks banyak baris. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, optional, containerClassName, className, id, rows = 4, ...rest },
  ref,
) {
  const { fieldId, hintId, errorId, describedBy } = useFieldIds(id, hint, error)
  return (
    <FieldShell
      fieldId={fieldId}
      hintId={hintId}
      errorId={errorId}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={containerClassName}
    >
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(fieldClass, 'min-h-24 resize-none px-3.5 py-3 leading-normal', className)}
        {...rest}
      />
    </FieldShell>
  )
})

export type SelectProps = FieldProps &
  SelectHTMLAttributes<HTMLSelectElement> & {
    /** Teks opsi kosong pertama, mis. "Bulan". */
    placeholder?: string
    /**
     * Sembunyikan label secara visual (tetap terbaca pembaca layar). Hanya
     * untuk select di dalam kelompok yang sudah punya judul terlihat, mis.
     * tiga select "Tanggal lahir".
     */
    labelHidden?: boolean
  }

/** Pilihan dari daftar (select bawaan browser dengan gaya field GlooMeet). */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    label,
    hint,
    error,
    optional,
    labelHidden,
    containerClassName,
    className,
    id,
    placeholder,
    children,
    ...rest
  },
  ref,
) {
  const { fieldId, hintId, errorId, describedBy } = useFieldIds(id, hint, error)
  return (
    <FieldShell
      fieldId={fieldId}
      hintId={hintId}
      errorId={errorId}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      labelHidden={labelHidden}
      className={containerClassName}
    >
      <div className="relative flex">
        <select
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(fieldClass, 'h-[50px] cursor-pointer appearance-none pr-9 pl-3.5', className)}
          {...rest}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {children}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
        />
      </div>
    </FieldShell>
  )
})
