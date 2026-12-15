import { describe, it, expect } from 'vitest'
import { Timestamp } from 'firebase/firestore'
import { createMockGroupsService } from '../mockService'
import { createMockDataset, MOCK_ADULT_UID } from '../mockData'
import type { GroupActor, MessageDoc, ChatQuery } from '../types'
import { groupRows } from './messageGrouping'
import { linkParts } from './messageLinks'
import { updatePins } from '../serviceGuards'
import { registerMessageRenderer, renderMessage } from './messageRenderers'
import { chatSlot, registerChatSlot } from './chatSlots'
import { isValidElement } from 'react'
import type { GlooAIMessage } from '../../../types'

const id = 'g-basis-data'
const profile = {
  accountMode: 'adult',
  displayName: 'Rizky',
  onboardingCompleted: true,
} as const
const actor: GroupActor = {
  uid: MOCK_ADULT_UID,
  profile,
  viewer: { limited: false, profile },
}
const now = Date.parse('2026-12-17T00:04:00+07:00')
const data = () => createMockDataset(now)
function setup(seed = data()) {
  const service = createMockGroupsService({
    data: seed,
    latencyMs: 0,
    now: () => now,
  })
  function read(options: ChatQuery = { mode: 'adult' }) {
    return new Promise<MessageDoc[]>((resolve, reject) => {
      const stop = service.watchMessages(
        id,
        options,
        (rows) => {
          stop()
          resolve(rows)
        },
        reject,
      )
    })
  }
  return { service, read }
}

describe('chat grup', () => {
  it('memisahkan tanggal di tengah malam WIB dan mengelompokkan pengirim', () => {
    const sample = data().messages[id][0]
    const messages = [-86400000 - 300000, -300000, 0, 1].map((ms) => ({
      ...sample,
      createdAt: Timestamp.fromMillis(now + ms),
    }))
    const rows = groupRows(messages, now)
    expect(rows.map((r) => r.separator)).toEqual(['Sel, 15 Des', 'Kemarin', 'Hari ini', null])
    expect(rows.map((r) => r.start)).toEqual([true, true, true, false])
  })
  it('hanya menautkan HTTP/HTTPS dan tidak mengubah isi teks', () => {
    const raw = '<b>halo</b> javascript:alert(1) https://example.com/a?q=1, http://contoh.id.'
    const parts = linkParts(raw)
    expect(parts.map((p) => p.text).join('')).toBe(raw)
    expect(parts.flatMap((p) => (p.href ? [p.href] : []))).toEqual([
      'https://example.com/a?q=1',
      'http://contoh.id/',
    ])
  })
  it('paginasi tepat saat 120 timestamp sama, tanpa pesan ganda', async () => {
    const seed = data()
    seed.messages[id].forEach((m) => (m.createdAt = Timestamp.fromMillis(now)))
    const { read } = setup(seed)
    const first = await read(),
      second = await read({ mode: 'adult', before: first[0] }),
      third = await read({ mode: 'adult', before: second[0] })
    expect([first.length, second.length, third.length]).toEqual([50, 50, 20])
    expect(new Set([...first, ...second, ...third].map((m) => m.id)).size).toBe(120)
  })
  it('audience disaring sebelum limit dan sebelum membaca pin', async () => {
    const seed = data()
    const target = seed.messages[id].at(-1)!
    target.audience = 'student'
    target.pinned = true
    const { read, service } = setup(seed)
    expect(await read()).toHaveLength(50)
    expect((await read()).some((m) => m.id === target.id)).toBe(false)
    expect((await read({ mode: 'student' })).at(-1)?.id).toBe(target.id)
    const pins = await new Promise<MessageDoc[]>((resolve) => {
      const stop = service.watchPins(id, 'adult', (value) => {
        stop()
        resolve(value)
      })
    })
    expect(pins.some((m) => m.id === target.id)).toBe(false)
  })
  it('batas 3 pin, hapus melepas pin, pesan terhapus tidak bisa dipin ulang', async () => {
    const { service } = setup()
    const pin = (n: number) => service.setPinned(actor, id, 'arsip-' + n, true)
    await pin(0)
    const result = await Promise.allSettled([pin(1), pin(2)])
    expect(result.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    await service.deleteMessage(actor, id, 'arsip-0')
    await expect(pin(0)).rejects.toMatchObject({ code: 'not_found' })
    await pin(3)
    expect(updatePins(['a', 'b', 'c'], 'c', true)).toHaveLength(3)
  })
  it('pengiriman ulang ID sama tidak ganda dan nama tetap tersedia', async () => {
    const seed = data()
    const { service, read } = setup(seed)
    const context = {
      id: 'retry',
      member: seed.members[id][0],
      sanction: null,
    }
    await service.sendMessage(actor, id, 'halo', context)
    await service.sendMessage(actor, id, 'halo', context)
    expect((await read()).filter((m) => m.id === 'retry')).toMatchObject([
      { senderDisplayName: 'Rizky Pratama' },
    ])
  })
  it('menampilkan fallback untuk jenis sesi yang belum terdaftar', () => {
    const seed = data()
    expect(
      renderMessage(
        { group: seed.groups[0], member: seed.members[id][0] },
        { ...seed.messages[id][0], type: 'session', sessionId: 's' },
      ),
    ).toMatch(/belum didukung/)
  })
  it('fitur tambahan bisa memasang renderer dan tombol tanpa mengubah layar chat', () => {
    const seed = data()
    const context = { group: seed.groups[0], member: seed.members[id][0] }
    const props = { ...context, insertText: () => {} }
    expect(chatSlot('composerAI', props)).toBeNull()
    registerChatSlot('composerAI', () => null)
    expect(chatSlot('composerAI', props)?.props).toEqual(props)
    registerMessageRenderer('glooai', ({ message }) => message.text)
    const message: GlooAIMessage = {
      ...seed.messages[id][0],
      type: 'glooai',
      senderId: 'glooai',
      text: 'Halo',
      agentRunId: 'run',
      steps: [],
    }
    const rendered = renderMessage(context, message)
    expect(isValidElement(rendered) && rendered.props).toEqual({
      ...context,
      message,
    })
  })
})
