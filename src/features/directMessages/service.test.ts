import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MOCK_ADULT_UID, MOCK_STUDENT_UID } from '../groups/mockData'

vi.mock('../../lib/firebase', async () => {
  const { initializeApp } = await import('firebase/app')
  const { getFirestore } = await import('firebase/firestore')
  return {
    auth: { currentUser: null },
    db: getFirestore(initializeApp({ projectId: 'demo-messaging' }, 'mock-messaging')),
  }
})
beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('VITE_USE_MOCK_AUTH', 'true')
  vi.stubEnv('VITE_USE_MOCK_DATA', 'true')
  vi.stubEnv('VITE_MOCK_STATUS', 'ready')
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

async function setup(mode: 'student' | 'adult' = 'adult') {
  vi.stubEnv('VITE_MOCK_USER', mode)
  const dm = await import('./service')
  const paths = await import('../../lib/firestore/paths')
  const { store } = await import('../messaging/store')
  const { mockPeers } = await import('./mockData')
  const uid = mode === 'student' ? MOCK_STUDENT_UID : MOCK_ADULT_UID
  const { peers, group } = mockPeers(uid)
  return { dm, paths, store, uid, peers, group }
}
it('menampilkan nama dan peran penerima dari grup bersama tanpa profil lengkap', async () => {
  const { dm, peers, group, uid } = await setup()
  const target = peers[2]
  const result = await dm.getChatRequestEligibility(target.uid, { originGroupId: group.id })
  expect(result.origins).toContainEqual({
    group: expect.objectContaining({ id: group.id }),
    target: { displayName: target.displayName, photoURL: target.photoURL, role: target.role },
  })
  expect((await dm.getChatRequestEligibility(uid)).origins).toEqual([])
  expect((await dm.getChatRequestEligibility('asing')).origins).toEqual([])
})
it.each(['adult', 'student'] as const)(
  'mengirim secara atomik dan membatasi akun %s',
  async (mode) => {
    const { dm, paths, store, uid, peers, group } = await setup(mode)
    const toUid = peers[2].uid
    const input = { toUid, originGroupId: group.id, reason: 'Mari bahas latihan nomor dua.' }
    const other = mode === 'student' ? MOCK_ADULT_UID : MOCK_STUDENT_UID
    expect((await dm.getChatRequestEligibility(other)).status).toBe('adult_student')
    expect((await dm.getChatRequestEligibility(peers[0].uid)).status).toBe('incoming_pending')
    expect((await dm.getChatRequestEligibility(peers[4].uid)).status).toBe('cooldown')
    expect((await dm.getChatRequestEligibility(peers[5].uid)).status).toBe('already_chatting')
    expect((await dm.getChatRequestEligibility(toUid)).status).toBe('ok')
    const attempts = await Promise.allSettled([
      dm.sendChatRequest(input),
      dm.sendChatRequest(input),
    ])
    expect(attempts.filter((a) => a.status === 'fulfilled')).toHaveLength(1)
    expect((await store.read(paths.chatRequestQuota(uid)))?.count).toBe(1)
    expect(await store.list(paths.notificationItems(toUid))).toMatchObject([
      { type: 'chat_request', fromUid: uid, ref: { requestId: uid + '_' + toUid } },
    ])
    await dm.cancelChatRequest(toUid)
    expect(await store.read(paths.chatRequest(uid, toUid))).toBeUndefined()
    expect((await dm.getChatRequestEligibility(toUid)).remaining).toBe(4)
  },
)
it('dua penerimaan bersamaan hanya membuat satu chat dan satu notifikasi', async () => {
  const { dm, paths, store, uid, peers } = await setup()
  const from = peers[0].uid
  const results = await Promise.allSettled([dm.acceptChatRequest(from), dm.acceptChatRequest(from)])
  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
  const id = paths.chatId(from, uid)
  expect((await store.read(paths.chat(id)))?.participantIds).toEqual([uid, from].sort())
  expect(await store.list(paths.notificationItems(from))).toMatchObject([
    { type: 'chat_request_accepted' },
  ])
  await dm.sendDirectMessage(id, ' Halo kamu ')
  expect((await store.read(paths.chat(id)))?.lastMessagePreview).toBe('Halo kamu')
  expect(await store.list(paths.chatMessages(id))).toMatchObject([
    { text: 'Halo kamu', senderId: uid },
  ])
  await expect(dm.sendDirectMessage(paths.chatId(uid, peers[7].uid), 'Halo')).rejects.toThrow()
  await dm.rejectChatRequest(peers[1].uid)
  expect(await store.list(paths.notificationItems(peers[1].uid))).toHaveLength(0)
  expect((await store.read(paths.chatRequest(peers[1].uid, uid)))?.status).toBe('rejected')
})
it('menolak blok balik, sanksi dan pengiriman tanpa grup bersama', async () => {
  const { dm, peers, uid, group } = await setup()
  const { getMockModerationStore } = await import('../moderation/mockStore')
  const { Timestamp } = await import('firebase/firestore')
  const { uid: toUid } = peers[2]
  const moderation = getMockModerationStore()
  moderation.update((s) => ({
    ...s,
    blocks: [{ id: 'x', blockerUid: toUid, blockedUid: uid, createdAt: Timestamp.now() }],
  }))
  expect((await dm.getChatRequestEligibility(toUid)).status).toBe('blocked')
  await expect(
    dm.sendChatRequest({ toUid, originGroupId: group.id, reason: 'Diskusi tugas kelompok.' }),
  ).rejects.toThrow()
  moderation.update((s) => ({
    ...s,
    blocks: [],
    sanctions: { [uid]: { uid, level: 'ban', updatedAt: Timestamp.now(), history: [] } },
  }))
  expect((await dm.getChatRequestEligibility(toUid)).status).toBe('sanctioned')
  expect((await dm.getChatRequestEligibility('asing')).status).toBe('no_shared_group')
})
it('menyimpan referensi saja, menggabungkan penanda dan membersihkan yang sudah dibaca', async () => {
  const { paths, store, uid } = await setup()
  const n = await import('../notifications/service')
  const { markRead } = await import('../readState/service')
  const ref = paths.notificationItems(uid)
  expect(await store.list(ref)).toHaveLength(9)
  const input = {
    type: 'approval_pending' as const,
    ref: { groupId: 'g', text: 'abaikan' },
    title: 'abaikan',
  }
  expect(n.checkedNotification(input)).toEqual({ type: 'approval_pending', ref: { groupId: 'g' } })
  await expect(n.notifyMany(Array(101).fill(uid), input)).rejects.toThrow()
  await n.notifyMany([uid, uid], input)
  expect(await store.list(ref)).toHaveLength(10)
  await n.markNotificationRead('chat_request')
  expect((await store.read(paths.notificationItem(uid, 'chat_request')))?.read).toBe(true)
  await n.deleteMyReadNotificationsOlderThan(0)
  expect((await store.list(ref)).every((x) => !x.read)).toBe(true)
  await n.markAllRead()
  expect((await store.list(ref)).every((x) => x.read)).toBe(true)
  vi.useFakeTimers()
  const write = vi.spyOn(store, 'batch')
  const pending = Promise.all([markRead('group:g'), markRead('group:g')])
  await vi.advanceTimersByTimeAsync(250)
  await pending
  expect(write).toHaveBeenCalledTimes(1)
  expect((await store.list(paths.readMarkers(uid))).map((r) => r.key).sort()).toEqual([
    'derived:all',
    'group:g',
  ])
})
