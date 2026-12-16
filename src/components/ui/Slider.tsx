import type { InputHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: string }

export function Slider({ label, className, ...props }: Props) {
  return (
    <label className="flex flex-col text-label font-medium">
      {label}
      <input {...props} type="range" className={cn('min-h-11 w-full cursor-pointer accent-acc', className)} />
    </label>
  )
}
