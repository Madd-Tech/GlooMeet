import { forwardRef, type ButtonHTMLAttributes, type MouseEvent, type ReactNode, type Ref } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { cn } from '../../lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonBaseProps {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Menampilkan spinner, menonaktifkan tombol, dan memasang aria-busy. */
  loading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
  className?: string
  children?: ReactNode
}

export type ButtonAsButtonProps = ButtonBaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof ButtonBaseProps> & { to?: undefined }

/** Dengan `to`, tombol dirender sebagai <Link> react-router. */
export type ButtonAsLinkProps = ButtonBaseProps &
  Omit<LinkProps, keyof ButtonBaseProps> & { disabled?: boolean }

export type ButtonProps = ButtonAsButtonProps | ButtonAsLinkProps

const variantClass: Record<ButtonVariant, string> = {
  primary: 'bg-pill text-pill-ink shadow-cta [&_svg]:text-pill-acc',
  secondary: 'bg-surface text-ink ring-[1.5px] ring-edge ring-inset hover:bg-surface-2',
  ghost: 'bg-transparent text-ink hover:bg-surface-2',
  danger: 'bg-err text-err-bg',
}

const sizeClass: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-4 text-small',
  md: 'min-h-12 px-5 text-body',
  lg: 'min-h-13 px-6 text-lead',
}

const disabledClass = 'bg-track text-muted shadow-none ring-0 hover:bg-track [&_svg]:text-muted cursor-not-allowed'

/**
 * Tombol standar GlooMeet. Pakai ini untuk semua tombol berteks; jangan
 * membuat tombol sendiri. Untuk tombol ikon saja, pakai IconButton.
 */
export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  function Button(props, ref) {
    const {
      variant = 'primary',
      size = 'md',
      loading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      className,
      children,
      ...rest
    } = props

    const isDisabled = Boolean(rest.disabled) || loading
    const classes = cn(
      'press inline-flex items-center justify-center gap-2 rounded-pill font-semibold whitespace-nowrap no-underline select-none cursor-pointer',
      '[&_svg]:size-[1.2em] [&_svg]:shrink-0',
      variantClass[variant],
      sizeClass[size],
      fullWidth && 'w-full',
      isDisabled && !loading && disabledClass,
      loading && 'cursor-wait',
      className,
    )

    const content = (
      <>
        {loading ? <LoaderCircle className="animate-spin" aria-hidden /> : leftIcon}
        {children}
        {!loading && rightIcon}
      </>
    )

    if ('to' in rest && rest.to !== undefined) {
      const { disabled: _d, onClick, ...linkProps } = rest as ButtonAsLinkProps
      void _d
      return (
        <Link
          ref={ref as Ref<HTMLAnchorElement>}
          {...linkProps}
          className={classes}
          aria-disabled={isDisabled || undefined}
          aria-busy={loading || undefined}
          onClick={(e: MouseEvent<HTMLAnchorElement>) => {
            if (isDisabled) {
              e.preventDefault()
              return
            }
            onClick?.(e)
          }}
        >
          {content}
        </Link>
      )
    }

    const { type = 'button', ...buttonProps } = rest as ButtonAsButtonProps
    return (
      <button
        ref={ref as Ref<HTMLButtonElement>}
        type={type}
        {...buttonProps}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={classes}
      >
        {content}
      </button>
    )
  },
)
