import { forwardRef, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '../../lib/cn'

interface IconButtonBaseProps {
  /** Wajib: tombol tanpa teks butuh nama aksesibel. Juga dipakai sebagai tooltip. */
  label: string
  icon: ReactNode
  /** 'plain' = tanpa latar, 'surface' = lingkaran putih berbayang (header prototipe). */
  variant?: 'plain' | 'surface'
  className?: string
}

export type IconButtonProps =
  | (IconButtonBaseProps &
      Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | keyof IconButtonBaseProps> & {
        to?: undefined
      })
  | (IconButtonBaseProps & Omit<LinkProps, 'children' | keyof IconButtonBaseProps>)

/** Tombol ikon 44×44 (target sentuh minimum). */
export const IconButton = forwardRef<HTMLButtonElement | HTMLAnchorElement, IconButtonProps>(
  function IconButton({ label, icon, variant = 'plain', className, ...rest }, ref) {
    const classes = cn(
      'press inline-flex size-11 shrink-0 items-center justify-center rounded-pill text-ink cursor-pointer',
      '[&_svg]:size-[22px] disabled:cursor-not-allowed disabled:text-muted',
      variant === 'plain' ? 'hover:bg-surface-2' : 'bg-surface shadow-soft',
      className,
    )
    if ('to' in rest && rest.to !== undefined) {
      return (
        <Link
          ref={ref as Ref<HTMLAnchorElement>}
          {...(rest as LinkProps)}
          aria-label={label}
          title={label}
          className={classes}
        >
          {icon}
        </Link>
      )
    }
    const { type = 'button', ...buttonProps } = rest as ButtonHTMLAttributes<HTMLButtonElement>
    return (
      <button
        ref={ref as Ref<HTMLButtonElement>}
        type={type}
        {...buttonProps}
        aria-label={label}
        title={label}
        className={classes}
      >
        {icon}
      </button>
    )
  },
)
