import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '../../lib/cn'

/** Tautan teks di layar auth. `standalone` = tautan sendiri dengan target sentuh 44 px. */
export function TextLink({
  className,
  standalone = false,
  ...rest
}: LinkProps & { standalone?: boolean }) {
  return (
    <Link
      className={cn(
        'font-medium text-ink underline decoration-acc decoration-2 underline-offset-4 hover:decoration-ink',
        standalone && 'inline-flex min-h-11 items-center',
        className,
      )}
      {...rest}
    />
  )
}
