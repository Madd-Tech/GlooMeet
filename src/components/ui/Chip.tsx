import { forwardRef, type ReactNode, type Ref } from 'react'
import { Shield, Sparkles, X } from 'lucide-react'
import { cn } from '../../lib/cn'

/** 'student' = label "Khusus pelajar", 'ai' = label konten buatan AI. */
export type ChipVariant = 'default' | 'student' | 'ai' | 'priority'

/** 'pill' = bulat penuh (filter). 'tag' = sudut 14 px untuk tag minat, sesuai prototipe. */
export type ChipShape = 'pill' | 'tag'

export interface ChipProps {
  variant?: ChipVariant
  /** Bentuk chip yang bisa dipilih. Default 'pill'. */
  shape?: ChipShape
  /** Ikon kiri. Variant student/ai sudah punya ikon bawaan. */
  icon?: ReactNode
  /**
   * Isi bila chip bisa dipilih (filter, tag minat). Chip dirender sebagai
   * <button aria-pressed>. Biarkan undefined untuk chip statis.
   */
  selected?: boolean
  onSelectedChange?: (selected: boolean) => void
  /** Isi bila chip bisa dihapus: memunculkan tombol × berlabel. */
  onRemove?: () => void
  /** Label tombol hapus. Default: "Hapus <teks chip>". */
  removeLabel?: string
  disabled?: boolean
  className?: string
  children?: ReactNode
}

const defaultIcon: Record<ChipVariant, ReactNode> = {
  default: null,
  student: <Shield aria-hidden />,
  priority: <Shield aria-hidden />,
  ai: <Sparkles aria-hidden />,
}

const defaultText: Record<ChipVariant, string | undefined> = {
  default: undefined,
  student: 'Khusus pelajar',
  priority: 'Prioritas tinggi',
  ai: 'AI',
}

const variantClass: Record<ChipVariant, string> = {
  default: 'bg-chip text-ink',
  student: 'bg-hl-soft text-ink',
  priority: 'bg-err text-err-bg font-semibold',
  ai: 'bg-acc text-acc-ink font-semibold tracking-wide',
}

export const Chip = forwardRef<HTMLElement, ChipProps>(function Chip(
  {
    variant = 'default',
    shape = 'pill',
    icon,
    selected,
    onSelectedChange,
    onRemove,
    removeLabel,
    disabled,
    className,
    children,
  },
  ref,
) {
  const label = children ?? defaultText[variant]
  const leading = icon ?? defaultIcon[variant]
  const iconClass = '[&_svg]:size-[1.1em] [&_svg]:shrink-0'

  if (selected !== undefined) {
    return (
      <button
        ref={ref as Ref<HTMLButtonElement>}
        type="button"
        aria-pressed={selected}
        disabled={disabled}
        onClick={() => onSelectedChange?.(!selected)}
        className={cn(
          'press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-pill border px-4 text-small font-medium whitespace-nowrap cursor-pointer',
          shape === 'tag' && 'rounded-field border-[1.5px] px-3.5',
          iconClass,
          selected
            ? 'border-pill bg-pill text-pill-ink [&_svg]:text-pill-acc'
            : cn('bg-surface text-ink hover:bg-surface-2', shape === 'tag' ? 'border-edge' : 'border-line'),
          disabled && cn('cursor-not-allowed', shape === 'tag' ? 'opacity-45' : 'opacity-60'),
          className,
        )}
      >
        {leading}
        {label}
      </button>
    )
  }

  const text = typeof label === 'string' ? label : undefined
  return (
    <span
      ref={ref as Ref<HTMLSpanElement>}
      className={cn(
        'inline-flex min-h-6 items-center gap-1 rounded-pill px-2.5 py-1 text-[12px] leading-tight font-medium whitespace-nowrap',
        iconClass,
        variantClass[variant],
        onRemove && 'min-h-8 gap-1.5 pr-1 pl-3 text-label',
        className,
      )}
    >
      {leading}
      {label}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label={removeLabel ?? (text ? `Hapus ${text}` : 'Hapus')}
          className="relative inline-flex size-6 items-center justify-center rounded-pill text-muted cursor-pointer hover:bg-surface hover:text-ink after:absolute after:-inset-2.5 after:content-['']"
        >
          <X aria-hidden className="size-4!" />
        </button>
      )}
    </span>
  )
})
