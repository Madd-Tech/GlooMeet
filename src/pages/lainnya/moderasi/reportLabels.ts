import type { ReportDoc } from '../../../features/moderation'
import type { ReportTarget } from '../../../types'

const TARGET_LABELS: Record<ReportTarget['kind'], string> = {
  groupMessage: 'Pesan grup',
  chatMessage: 'Pesan pribadi',
  user: 'Anggota',
  group: 'Grup',
}

export function targetLabel(target: ReportTarget): string {
  return TARGET_LABELS[target.kind]
}

/** Laporan yang melibatkan akun pelajar (pelapor, terlapor, atau kategori ajakan kontak). */
export function involvesStudent(report: ReportDoc): boolean {
  return (
    report.reporterMode === 'student' ||
    report.reportedMode === 'student' ||
    report.category === 'student_contact'
  )
}
