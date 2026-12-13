import {
  forwardRef,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type MouseEventHandler,
  type ReactNode,
  type Ref,
} from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '../../lib/cn'

export type CardVariant = 'default' | 'ticket'
/** Khusus ticket: 'light' = kertas putih, 'strong' = kertas warna --pill (sesi utama). */
export type TicketTone = 'light' | 'strong'

interface CardBaseProps {
  variant?: CardVariant
  tone?: TicketTone
  /** Jarak dalam untuk variant default. Ticket punya padding sendiri (kiri lebar untuk lubang). */
  padding?: 'none' | 'sm' | 'md' | 'lg'
  className?: string
  children?: ReactNode
}

export type CardStaticProps = CardBaseProps &
  Omit<HTMLAttributes<HTMLElement>, 'onClick'> & {
    as?: 'div' | 'article' | 'section' | 'li'
    to?: undefined
    onClick?: undefined
  }

export type CardButtonProps = CardBaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> & {
    onClick: MouseEventHandler<HTMLButtonElement>
    to?: undefined
  }

export type CardLinkProps = CardBaseProps & LinkProps

/**
 * Kartu. Tanpa `to`/`onClick` = statis; dengan `onClick` = <button>;
 * dengan `to` = <Link>. Versi interaktif punya hover dan fokus keyboard.
 */
export type CardProps = CardStaticProps | CardButtonProps | CardLinkProps

const paddingClass = { none: 'p-0', sm: 'p-3', md: 'p-4', lg: 'p-5' }

export const Card = forwardRef<HTMLElement, CardProps>(function Card(props, ref) {
  const { variant = 'default', tone = 'light', padding = 'md', className, children, ...rest } = props
  const interactive = ('to' in rest && rest.to !== undefined) || typeof rest.onClick === 'function'

  const classes = cn(
    variant === 'ticket'
      ? 'gm-ticket flex flex-col gap-1'
      : cn('bg-surface text-ink rounded-card shadow-soft', paddingClass[padding]),
    interactive &&
      'press w-full text-left no-underline cursor-pointer hover:shadow-pop focus-visible:outline-offset-[3px]',
    interactive && variant === 'default' && 'block',
    className,
  )
  const dataTone = variant === 'ticket' ? tone : undefined

  if ('to' in rest && rest.to !== undefined) {
    return (
      <Link
        ref={ref as Ref<HTMLAnchorElement>}
        {...(rest as LinkProps)}
        data-tone={dataTone}
        className={classes}
      >
        {children}
      </Link>
    )
  }
  if (typeof rest.onClick === 'function') {
    const { type = 'button', ...buttonProps } = rest as CardButtonProps
    return (
      <button
        ref={ref as Ref<HTMLButtonElement>}
        type={type}
        {...buttonProps}
        data-tone={dataTone}
        className={classes}
      >
        {children}
      </button>
    )
  }
  const { as: Tag = 'div', ...staticProps } = rest as CardStaticProps
  return (
    <Tag
      // Tag bisa div/article/section/li; semuanya HTMLElement.
      ref={ref as Ref<never>}
      {...staticProps}
      data-tone={dataTone}
      className={classes}
    >
      {children}
    </Tag>
  )
})

/** Garis putus-putus pemisah bagian di dalam kartu (termasuk tiket). */
export function CardDivider({ className }: { className?: string }) {
  return <hr className={cn('gm-dash my-2', className)} />
}
