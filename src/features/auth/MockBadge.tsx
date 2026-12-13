import { FlaskConical } from 'lucide-react'
import { Chip } from '../../components/ui'

/** Penanda mode dummy di pojok kiri atas, supaya tidak tertukar dengan data asli. */
export function MockBadge({ label }: { label: string }) {
  return (
    <div className="pointer-events-none fixed top-[calc(env(safe-area-inset-top)+4px)] left-1 z-(--z-toast) opacity-90">
      <Chip icon={<FlaskConical aria-hidden />} className="bg-pill text-pill-ink shadow-soft">
        Mode dummy · {label}
      </Chip>
    </div>
  )
}
