import { expect, it } from 'vitest'
import { createThreadData } from './mockData'
import { threadPath, visibleThreads } from './threadLinks'

it('menjaga ID grup dan induk sebagai dua segmen URL', () => {
  expect(threadPath('grup satu', 'id?#')).toBe('/grup/grup%20satu/utas/id%3F%23')
})

it('menyembunyikan utas dari pengirim diblokir atau induk dan konteks yang dihapus', () => {
  const { entries, extra } = createThreadData(Date.now())
  const ai = entries[0].thread
  const messages = [...extra.values()].filter(
    (m) => m.id === ai.rootMessageId || m.id === ai.contextMessageId,
  )
  expect(visibleThreads([ai], messages, new Set())).toEqual([ai])
  expect(visibleThreads([ai], [], new Set([ai.createdBy]))).toEqual([])
  for (const m of messages) {
    expect(visibleThreads([ai], [{ ...m, deletedAt: ai.createdAt }], new Set())).toEqual([])
  }
})
