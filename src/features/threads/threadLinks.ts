import type { Message, Thread } from '../../types'

/** ID induk dipakai sejak sebelum balasan pertama disimpan. */
export function threadPath(group: string, id: string) {
  return '/grup/' + encodeURIComponent(group) + '/utas/' + encodeURIComponent(id)
}

/** Sembunyikan judul yang berasal dari pesan terhapus atau pengirim yang diblokir. */
export function visibleThreads(
  threads: Thread[],
  messages: Message[],
  blocked: ReadonlySet<string>,
) {
  const hidden = new Set(
    messages.filter((m) => m.deletedAt || blocked.has(m.senderId)).map((m) => m.id),
  )
  return threads
    .filter(
      (t) =>
        !blocked.has(t.createdBy) &&
        !hidden.has(t.rootMessageId) &&
        !(t.contextMessageId && hidden.has(t.contextMessageId)),
    )
    .sort(
      (a, b) =>
        (b.lastReplyAt ?? b.createdAt).toMillis() - (a.lastReplyAt ?? a.createdAt).toMillis(),
    )
}
