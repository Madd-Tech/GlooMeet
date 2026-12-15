import { ShieldAlert } from 'lucide-react'
import { Chip } from '../../../components/ui'
import type { ReportDoc } from '../../../features/moderation'
import { involvesStudent } from './reportLabels'

/** Chip prioritas tinggi yang mencolok (merah), sesuai prototipe. */
export function PriorityChip({ report, long = false }: { report: ReportDoc; long?: boolean }) {
  const text = involvesStudent(report)
    ? long
      ? 'Prioritas · akun pelajar'
      : 'Akun pelajar'
    : 'Prioritas tinggi'
  return (
    <Chip icon={<ShieldAlert aria-hidden />} className="bg-err font-semibold text-surface">
      {text}
    </Chip>
  )
}
