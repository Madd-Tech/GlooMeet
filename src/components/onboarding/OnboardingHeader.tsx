import { ChevronLeft } from 'lucide-react'
import { cn } from '../../lib/cn'
import { ThemeToggle } from '../layout'
import { IconButton } from '../ui'

interface OnboardingHeaderProps {
  step: number
  total: number
  /** Kosong = tidak ada tombol kembali (langkah pertama). */
  onBack?: () => void
}

/** Header onboarding: tombol kembali, "Langkah n dari 4", tombol tema, dan bilah kemajuan. */
export function OnboardingHeader({ step, total, onBack }: OnboardingHeaderProps) {
  return (
    <header className="flex flex-col gap-2 px-6 pt-4">
      <div className="flex min-h-11 items-center gap-1">
        {onBack ? (
          <IconButton
            label="Kembali ke langkah sebelumnya"
            icon={<ChevronLeft aria-hidden />}
            onClick={onBack}
            className="-ml-3"
          />
        ) : (
          <span className="-ml-3 size-11 shrink-0" aria-hidden />
        )}
        <span className="num flex-1 text-label font-medium text-muted">
          Langkah {step} dari {total}
        </span>
        <ThemeToggle className="-mr-3" />
      </div>
      <div
        role="progressbar"
        aria-label="Kemajuan onboarding"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-valuetext={`Langkah ${step} dari ${total}`}
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-1.25 rounded-pill transition-colors duration-(--dur-slow) ease-standard',
              i < step ? 'bg-acc' : 'bg-line',
            )}
          />
        ))}
      </div>
    </header>
  )
}
