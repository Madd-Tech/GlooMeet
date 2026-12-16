import type { AccountMode } from '../../types'
import type { MessageDoc } from '../groups'
import { compareMessages } from '../groups/chat/messageGrouping'
import { threadService } from './service'
import { visible } from './threadMutation'

/** Masukkan hanya pertanyaan dan jawaban dummy. Balasan tetap berada di subkoleksi utas. */
export function withThreadExamples(groupId: string, mode: AccountMode, rows: MessageDoc[]) {
  const examples = threadService.mockOrigins?.(groupId)
  if (!examples?.length) return rows
  const ids = new Set(rows.map((m) => m.id))
  return [...rows, ...examples.filter((m) => visible(m, mode) && !ids.has(m.id))].sort(
    compareMessages,
  )
}
