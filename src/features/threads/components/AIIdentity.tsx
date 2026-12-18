import { Avatar } from '../../../components/ui'
import { formatJam } from '../../../lib/date'
import type { Message } from '../../../types'

export function AIIdentity({ message, preview = false }: { message: Message; preview?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <Avatar name="GlooAI" variant="glooai" size="sm" />
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-caption text-muted">
        <strong className="font-semibold text-ink">GlooAI</strong>
        <span className="rounded-sm bg-acc px-1.5 py-0.5 font-semibold text-acc-ink">AI</span>
        <time className="num">{formatJam(message.createdAt)}</time>
        {preview && <span>menjawab di utas</span>}
      </div>
    </div>
  )
}
