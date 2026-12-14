import { ChevronLeft } from 'lucide-react'
import { cn } from '../../lib/cn'
import { IconButton } from '../ui'

interface OnboardingHeaderProps {
  step: number
  total: number
  /** Kosong = tidak ada tombol kembali (langkah pertama). */
  onBack?: () => void
}

/** Header onboarding: tombol kembali, "Langkah n dari 4", dan bilah kemajuan. */
export function OnboardingHeader({ step, total, onBack }: OnboardingHeaderProps) {
  return (
    <header className="flex flex-col gap-2.5 pt-3.5 pr-4 pl-1">
      <div className="flex min-h-11 items-center gap-1.5">
        {onBack ? (
          <IconButton label="Kembali ke langkah sebelumnya" icon={<ChevronLeft aria-hidden />} onClick={onBack} />
        ) : (
          <span className="size-11 shrink-0" aria-hidden />
        )}
        <span className="num text-label font-medium text-muted">
          Langkah {step} dari {total}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Kemajuan onboarding"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-valuetext={`Langkah ${step} dari ${total}`}
        className="grid gap-1.5 pl-3"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-1.5 rounded-pill transition-colors duration-(--dur-base) ease-standard',
              i < step ? 'bg-acc' : 'bg-track',
            )}
          />
        ))}
      </div>
    </header>
  )
}
