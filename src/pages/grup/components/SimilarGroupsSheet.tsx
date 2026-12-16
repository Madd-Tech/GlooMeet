import { Avatar, Button, Sheet } from '../../../components/ui'
import { LEVEL_LABEL, memberCountLabel, type GroupDoc } from '../../../features/groups'
import { formatRelatif } from '../../../lib/date'

interface SimilarGroupsSheetProps {
  open: boolean
  onClose: () => void
  groups: GroupDoc[]
  /** "Tetap buat grup baru": sheet ditutup lalu grup dibuat. */
  onCreateAnyway: () => void
}

/** Muncul saat "Buat grup" ditekan dan sudah ada grup aktif dengan topik dan jenjang sama. */
export function SimilarGroupsSheet({
  open,
  onClose,
  groups,
  onCreateAnyway,
}: SimilarGroupsSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Sudah ada grup aktif yang membahas topik ini"
      description="Gabung ke grup yang sudah ada supaya teman belajarmu lebih banyak."
      footer={
        <Button variant="secondary" className="w-full" onClick={onCreateAnyway}>
          Tetap buat grup baru
        </Button>
      }
    >
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {groups.map((group) => (
          <li key={group.id} className="flex flex-wrap items-center gap-2 rounded-tile border border-line bg-surface p-3">
            <span aria-hidden>
              <Avatar name={group.name} shape="rounded" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-small font-semibold wrap-anywhere">{group.name}</span>
              <span className="num text-caption text-muted">
                {memberCountLabel(group)} · {LEVEL_LABEL[group.targetLevel]} · Aktif{' '}
                {formatRelatif(group.lastActivityAt)}
              </span>
            </span>
            <Button
              size="sm"
              variant="secondary"
              to={`/grup/${group.id}`}
              aria-label={`Lihat grup ${group.name}`}
            >
              Lihat grup
            </Button>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
