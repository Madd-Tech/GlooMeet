import { Bell, CheckCircle2, ChevronRight, MessagesSquare, Sparkles } from 'lucide-react'
import { Card } from '../../../components/ui'
import { formatJam, formatTanggal, dayKey } from '../../../lib/date'
import { cn } from '../../../lib/cn'
import type { Thread } from '../../../types'
import { threadPath } from '../threadLinks'

interface Props {
  thread: Thread
  author?: string
  detail?: { following: boolean; unread: boolean; today: string }
}

/** Satu identitas utas untuk sheet chat dan hasil pencarian. */
export function ThreadRow({ thread: t, author, detail }: Props) {
  const ai = t.kind === 'glooai'
  const Icon = ai && detail ? Sparkles : MessagesSquare
  const time = t.lastReplyAt ?? t.createdAt
  const finished = t.status === 'resolved'
  return (
    <Card
      padding="sm"
      className={cn(
        'flex items-center gap-3 rounded-tile',
        detail ? 'bg-surface shadow-soft' : 'bg-bg shadow-none',
      )}
      to={threadPath(t.groupId, t.id)}
    >
      <span
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-field',
          !detail ? 'bg-surface' : ai ? 'bg-acc text-acc-ink' : 'bg-bg',
        )}
      >
        <Icon aria-hidden className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        {detail && (ai || finished || detail.following || detail.unread) && (
          <span className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption font-medium text-muted">
            {ai && <span>GlooAI</span>}
            {finished && (
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 aria-hidden className="size-3.5" />
                Selesai
              </span>
            )}
            {detail.following && (
              <span className="inline-flex items-center gap-1">
                <Bell aria-hidden className="size-3.5" />
                Diikuti
              </span>
            )}
            {detail.unread && (
              <span className="inline-flex items-center gap-1 text-ink">
                <span className="size-2 rounded-pill bg-acc" />
                Baru
              </span>
            )}
          </span>
        )}
        <span
          className={cn(
            'block text-body font-medium',
            detail ? '[overflow-wrap:anywhere]' : 'truncate',
          )}
        >
          {t.title}
        </span>
        <span className={cn('num block text-muted', detail ? 'mt-1 text-caption' : 'text-small')}>
          {ai ? 'Ditanya' : 'Dimulai'} {author?.split(' ')[0] || 'anggota'} · {t.replyCount} balasan
          {detail
            ? ' · ' + (dayKey(time) === detail.today ? formatJam(time) : formatTanggal(time))
            : t.lastReplyAt && ' · terakhir ' + formatJam(t.lastReplyAt)}
          {!detail && finished && ' · Selesai'}
        </span>
      </span>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-muted" />
    </Card>
  )
}
