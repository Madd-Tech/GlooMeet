import { dayKey, formatTanggal } from '../../../lib/date'
import type { ChatCursor, MessageDoc } from '../types'

export function compareMessages(a: ChatCursor, b: ChatCursor) {
  return (
    a.createdAt.seconds - b.createdAt.seconds ||
    a.createdAt.nanoseconds - b.createdAt.nanoseconds ||
    (a.id === b.id ? 0 : a.id < b.id ? -1 : 1)
  )
}

export function groupRows(messages: MessageDoc[], now = Date.now()) {
  const today = dayKey(now)
  const yesterday = dayKey(now - 86400000)
  let lastDay = ''
  return messages.map((message, i) => {
    const day = dayKey(message.createdAt)
    const separator =
      day === lastDay
        ? null
        : day === today
          ? 'Hari ini'
          : day === yesterday
            ? 'Kemarin'
            : formatTanggal(message.createdAt, {
                tahun: day.slice(0, 4) !== today.slice(0, 4),
              })
    lastDay = day
    const previous = messages[i - 1]
    return {
      message,
      separator,
      start:
        !!separator ||
        previous?.senderId !== message.senderId ||
        !!previous?.deletedAt ||
        !!message.deletedAt,
    }
  })
}
