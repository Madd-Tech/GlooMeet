import { it, expect } from 'vitest'
import { buildThreadDoc, buildReplyUpdate, checkedTitle, addFollower } from './threadModel'

const now = Symbol('serverTimestamp')
const input = {
  groupId: 'g',
  rootMessageId: 'a',
  rootCreatedAt: now,
  createdBy: 'user',
  text: '@GlooAI Jelaskan efek',
  audience: 'student' as const,
  kind: 'glooai' as const,
  contextMessageId: 'q',
}
it('membuat dokumen tanpa id atau balasan fiktif dan mempertahankan sentinel server', () => {
  const t = buildThreadDoc(input, { now })
  expect(t).toMatchObject({
    title: 'Jelaskan efek',
    createdAt: now,
    rootCreatedAt: now,
    replyCount: 0,
    followerUids: ['user'],
    audience: 'student',
    contextMessageId: 'q',
  })
  expect(t).not.toHaveProperty('id')
  expect(t).not.toHaveProperty('lastReplyAt')
  expect(() => buildThreadDoc({ ...input, createdBy: 'glooai' }, { now })).toThrow()
})
it('memvalidasi judul 3–80 karakter', () => {
  for (const n of [3, 80]) expect(checkedTitle('a'.repeat(n))).toHaveLength(n)
  for (const n of [2, 81]) expect(() => checkedTitle('a'.repeat(n))).toThrow()
})
it('membatasi avatar dan preview, tanpa mutasi atau duplikasi pengikut', () => {
  const t = buildThreadDoc(input, { now })
  const people = Array.from({ length: 20 }, (_, i) => String(i))
  const reply = { id: 'b', senderId: 'new', text: '😊'.repeat(121) }
  const result = buildReplyUpdate({ ...t, participantUids: people }, reply, { now })
  expect(result).toMatchObject({
    replyCount: 1,
    lastReplyAt: now,
    lastReplyMessageId: 'b',
    lastReplySenderId: 'new',
    lastReplyPreview: '😊'.repeat(120),
    participantUids: people,
    followerUids: ['user', 'new'],
  })
  expect(t.followerUids).toEqual(['user'])
  const full = Array.from({ length: 100 }, (_, i) => String(i))
  expect(addFollower(full, '1')).toEqual(full)
  expect(() => addFollower(full, 'new')).toThrow()
})
