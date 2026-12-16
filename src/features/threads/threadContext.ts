import type { AccountMode, Message, Thread } from '../../types'
import type { ContextMessage, ThreadContext } from './types'
import { visible } from './threadMutation'

/** Ambil teks yang boleh dibaca saja. Jangan sertakan langkah internal agen atau isi pesan terhapus. */
export function compactContext(
  mode: AccountMode,
  thread: Thread,
  root: Message | undefined,
  question: Message | undefined,
  replies: Message[],
): ThreadContext {
  const compact = (m?: Message): ContextMessage | null =>
    m && !m.deletedAt && visible(m, mode) && (m.type === 'text' || m.type === 'glooai')
      ? { id: m.id, senderId: m.senderId, text: m.text }
      : null
  const origin = compact(root)
  if (!origin || origin.id !== thread.rootMessageId || !visible(thread, mode))
    throw new Error('Pesan induk tidak tersedia.')
  return {
    root: origin,
    context: question?.id === thread.contextMessageId ? compact(question) : null,
    replies: replies.flatMap((m) => compact(m) ?? []),
  }
}
