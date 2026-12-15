import { Check, Clock, Lock } from 'lucide-react'
import { Avatar, Card, Chip } from '../../../components/ui'
import { LEVEL_LABEL, memberCountLabel, type GroupDoc } from '../../../features/groups'
import { cn } from '../../../lib/cn'
import { formatRelatif } from '../../../lib/date'

export interface GroupCardProps {
  group: GroupDoc
  joined?: boolean
  /** Panel tablet/desktop: kartu memilih grup, bukan pindah halaman. */
  onSelect?: () => void
  /** Kartu yang sedang dibuka di panel detail. */
  selected?: boolean
  className?: string
}

/** Kartu grup di Jelajah dan Rekomendasi. Seluruh kartu bisa diklik. */
export function GroupCard({ group, joined, onSelect, selected, className }: GroupCardProps) {
  const full = group.memberCount >= group.capacity
  const percent = Math.min(100, Math.round((group.memberCount / group.capacity) * 100))

  const body = (
    <>
      <span className="flex items-start gap-2.5">
        <span aria-hidden>
          <Avatar name={group.name} shape="rounded" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
          <span className="text-body font-semibold">{group.name}</span>
          <span className="num flex items-center gap-1.5 text-caption text-muted">
            <Clock aria-hidden className="size-3.5" />
            Aktif {formatRelatif(group.lastActivityAt)}
          </span>
        </span>
      </span>
      <span className="flex flex-wrap gap-1.5">
        <Chip>{group.topic}</Chip>
        <Chip>{LEVEL_LABEL[group.targetLevel]}</Chip>
        <Chip icon={group.visibility === 'private' ? <Lock aria-hidden /> : undefined}>
          {group.visibility === 'private' ? 'Privat' : 'Publik'}
        </Chip>
        {group.studentOnly && <Chip variant="student" />}
      </span>
      <span className="flex items-center gap-3 border-t border-dashed border-line pt-2.5">
        <span className="flex flex-1 flex-col gap-1.5">
          <span className="num text-small font-medium">
            {memberCountLabel(group)}
            {full && <span className="text-muted"> · Penuh</span>}
          </span>
          <span aria-hidden className="block h-1.5 overflow-hidden rounded-pill bg-track">
            <span
              className={cn('block h-full rounded-pill', full ? 'bg-muted' : 'bg-acc')}
              style={{ width: `${percent}%` }}
            />
          </span>
        </span>
        {joined && (
          <Chip icon={<Check aria-hidden />} className="shrink-0">
            Sudah bergabung
          </Chip>
        )}
      </span>
    </>
  )

  const classes = cn(
    'flex w-full flex-col gap-2.5',
    selected && 'ring-2 ring-ink ring-inset',
    className,
  )

  if (onSelect) {
    return (
      <Card onClick={onSelect} aria-pressed={selected} padding="sm" className={classes}>
        {body}
      </Card>
    )
  }
  return (
    <Card to={`/grup/${group.id}`} padding="sm" className={classes}>
      {body}
    </Card>
  )
}
