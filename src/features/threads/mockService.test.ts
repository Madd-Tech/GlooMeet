import { it, expect, vi } from 'vitest'
import { Timestamp } from 'firebase/firestore'
import { createMockGroupsService } from '../groups/mockService'
import { MOCK_ADULT_UID, MOCK_STUDENT_UID } from '../groups/mockData'
import type { Subscribe } from '../groups/useWatch'
import { createMockThreads } from './mockService'
import type { Viewer } from './types'

const adult: Viewer = { uid: MOCK_ADULT_UID, mode: 'adult' }
const student: Viewer = { uid: MOCK_STUDENT_UID, mode: 'student' }
const group = 'g-basis-data',
  id = group + '-m02'
const react = 'g-react-dasar'
it('memuat hanya pesan induk dan pertanyaan asal untuk detail GlooAI', async () => {
  const { service } = setup()
  const origins = await read(service.watchOrigins(adult, react, 'react-answer', 'react-question'))
  expect(origins.map((m) => m.id)).toEqual(['react-answer', 'react-question'])
  expect(origins[1].senderDisplayName).toBeTruthy()
  expect(await read(service.watchOrigins(adult, react, 'react-question'))).toEqual([origins[1]])
})
function setup() {
  let uid = adult.uid
  const service = createMockThreads(createMockGroupsService({ latencyMs: 0 }), () => uid)
  return {
    service,
    login: (v: Viewer) => {
      uid = v.uid
    },
  }
}
function read<T>(watch: Subscribe<T>) {
  return new Promise<T>((resolve, reject) => {
    const stop = watch((value) => {
      stop()
      resolve(value)
    }, reject)
  })
}
it('menjaga satu utas untuk dua balasan pertama bersamaan dan melepas listener', async () => {
  const { service } = setup()
  const watch = service.watchThreads(adult, { kind: 'detail', groupId: group, threadId: id })
  const next = vi.fn()
  const stop = watch(next, vi.fn())
  await Promise.all(
    ['Satu', 'Dua'].map((text) => service.mutate(group, id, { type: 'start', text })),
  )
  expect(next.mock.lastCall?.[0]).toMatchObject([{ id, replyCount: 2, followerUids: [adult.uid] }])
  stop()
  const count = next.mock.calls.length
  await service.mutate(group, id, { type: 'unfollow' })
  expect(next).toHaveBeenCalledTimes(count)
  expect((await read(watch))[0].followerUids).toEqual([])
  await service.mutate(group, id, { type: 'reply', text: 'Tiga' })
  expect((await read(watch))[0].followerUids).toEqual([adult.uid])
  expect((await service.context(group, id, 2)).replies.map((m) => m.text)).toEqual(['Dua', 'Tiga'])
})
it('menolak induk terhapus, grup lain, balasan kosong dan utas bersarang', async () => {
  const { service } = setup()
  for (const root of [group + '-m14', group + '-m07-reply-1'])
    await expect(service.mutate(group, root, { type: 'start', text: 'Halo' })).rejects.toThrow()
  await expect(service.mutate(group, id, { type: 'start', text: '  ' })).rejects.toThrow()
  expect(
    await read(service.watchThreads(adult, { kind: 'detail', groupId: group, threadId: id })),
  ).toEqual([])
  await expect(service.context('g-utbk-saintek', 'g-utbk-saintek-m09', 10)).rejects.toThrow()
})
it('menyediakan 3 utas dan 15 balasan dengan konteks AI terbatas', async () => {
  const { service, login } = setup()
  const ai = await service.context(react, 'react-answer', 20)
  expect(ai.context?.id).toBe('react-question')
  expect(ai.root).not.toHaveProperty('steps')
  const db = await service.context(group, group + '-m07', 20)
  login(student)
  const utbk = await service.context('g-utbk-saintek', 'g-utbk-saintek-m09', 20)
  expect([db, ai, utbk].map((x) => x.replies.length)).toEqual([5, 5, 5])
  await expect(
    service.mutate('g-utbk-saintek', 'g-utbk-saintek-m09', { type: 'reply', text: 'Tes' }),
  ).rejects.toThrow()
})
it('mengelola status, judul, dan menghapus teks termasuk preview dan konteks', async () => {
  const { service, login } = setup()
  const root = group + '-m07'
  const watch = service.watchThreads(adult, { kind: 'detail', groupId: group, threadId: root })
  await service.mutate(group, root, { type: 'rename', title: 'Belajar JOIN' })
  await service.mutate(group, root, { type: 'resolve' })
  await expect(service.mutate(group, root, { type: 'reply', text: 'Tes' })).rejects.toThrow()
  await service.mutate(group, root, { type: 'reopen' })
  await service.mutate(group, root, { type: 'delete', messageId: root + '-reply-4' })
  const [t] = await read(watch)
  expect(t).toMatchObject({ status: 'active', title: 'Belajar JOIN', lastReplyPreview: '' })
  expect(t.resolvedBy).toBeUndefined()
  expect((await service.context(group, root, 10)).replies).toHaveLength(4)
  login(student)
  await expect(
    service.mutate('g-utbk-saintek', 'g-utbk-saintek-m09', {
      type: 'delete',
      messageId: 'g-utbk-saintek-m09-reply-0',
    }),
  ).rejects.toThrow()
})
it('menyaring audience, pengikut, rentang waktu, cursor dan konteks', async () => {
  const { service, login } = setup()
  login(student)
  const input = {
    groupId: react,
    rootMessageId: 'ai',
    kind: 'glooai' as const,
    rootMessage: { text: 'Belajar efek', audience: 'student' as const },
  }
  await service.mutate(react, 'ai', { type: 'create', input })
  await service.mutate(react, 'ai', { type: 'reply', text: 'Pertanyaan pelajar' })
  await expect(service.mutate(react, 'ai', { type: 'create', input })).rejects.toThrow()
  const options = { filter: 'following' as const, status: 'active' as const }
  const q = { kind: 'group' as const, groupId: react, options }
  const rows = await read(service.watchThreads(student, q))
  expect(rows.map((x) => x.id)).toEqual(['ai', 'react-answer'])
  expect(
    await read(service.watchThreads(student, { ...q, options: { ...options, cursor: rows[0] } })),
  ).toEqual(rows.slice(1))
  expect(
    await read(
      service.watchThreads(student, {
        kind: 'chat',
        groupId: react,
        since: Timestamp.fromMillis(Date.now() - 60000),
      }),
    ),
  ).toEqual([rows[0]])
  login(adult)
  expect(await read(service.watchThreads(adult, q))).toEqual(rows.slice(1))
  expect(await read(service.watchReplies(adult, react, 'ai', 50))).toEqual([])
  await expect(service.context(react, 'ai', 5)).rejects.toThrow()
  await expect(service.mutate(react, 'ai', { type: 'reply', text: 'Tes' })).rejects.toThrow()
})
