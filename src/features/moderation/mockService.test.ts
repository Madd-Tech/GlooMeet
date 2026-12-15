import { describe, expect, it } from 'vitest'
import type { AccountMode } from '../../types'
import { isGroupError } from '../groups/groupErrors'
import { createMockDataset, MOCK_ADULT_UID, MOCK_STUDENT_UID } from '../groups/mockData'
import { createMockGroupsService } from '../groups/mockService'
import type { GroupActor, JoinBlockers, MessageDoc } from '../groups/types'
import { nextSanction } from './guards'
import { isModerationError, type ModerationErrorCode } from './moderationErrors'
import { REPORT_DAILY_LIMIT } from './moderationRules'
import { createMockModerationService } from './mockService'
import { createMockModerationState, createMockModerationStore } from './mockStore'
import { reportForMessage } from './reportTargets'
import type { BlockDoc, ModerationActor, ReportDoc } from './types'

const NOW = new Date('2026-03-10T15:00:00+07:00').getTime()
const HOUR = 3_600_000

function setup(clock = { now: NOW }) {
  const store = createMockModerationStore({
    persist: false,
    initial: createMockModerationState(NOW),
  })
  const groups = createMockGroupsService({
    data: createMockDataset(NOW),
    latencyMs: 0,
    now: () => clock.now,
    moderation: store,
  })
  const moderation = createMockModerationService({
    store,
    groups,
    latencyMs: 0,
    now: () => clock.now,
  })
  return { store, groups, moderation, clock }
}

const rizky: ModerationActor = { uid: MOCK_ADULT_UID, mode: 'adult' }
const nabila: ModerationActor = { uid: MOCK_STUDENT_UID, mode: 'student' }

function groupActor(uid: string, accountMode: AccountMode): GroupActor {
  const profile = { displayName: 'Penguji', accountMode, onboardingCompleted: true }
  return { uid, profile, viewer: { profile, limited: false } }
}

async function errorOf(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (e: unknown) => e,
  )
}
async function expectError(promise: Promise<unknown>, code: ModerationErrorCode) {
  const error = await errorOf(promise)
  expect(isModerationError(error, code), `harusnya ${code}, dapat ${String(error)}`).toBe(true)
}

function first<T>(subscribe: (next: (value: T) => void) => () => void): Promise<T> {
  return new Promise((resolve) => {
    const stop = subscribe((value) => {
      stop()
      resolve(value)
    })
  })
}

async function messageOf(
  groups: ReturnType<typeof setup>['groups'],
  groupId: string,
  id: string,
): Promise<MessageDoc> {
  const list = await groups.getMessageContext(groupId, id, 0, 0)
  return list[0]
}

describe('lapor', () => {
  it('laporan dari akun pelajar masuk prioritas tinggi dengan bukti otomatis', async () => {
    const { groups, moderation, store } = setup()
    const message = await messageOf(groups, 'g-utbk-saintek', 'g-utbk-saintek-m02')
    const subject = reportForMessage('g-utbk-saintek', message, {
      displayName: 'Dimas Saputra',
      accountMode: 'adult',
    })
    const id = await moderation.submitReport(nabila, {
      ...subject,
      category: 'spam',
      note: '  promosi terus  ',
    })
    const report = store.read().reports.find((r) => r.id === id) as ReportDoc
    expect(report.priority).toBe('high')
    expect(report.status).toBe('open')
    expect(report.reporterId).toBe(MOCK_STUDENT_UID)
    expect(report.reportedUid).toBe('u-dimas')
    expect(report.evidence).toMatchObject({
      groupId: 'g-utbk-saintek',
      messageId: 'g-utbk-saintek-m02',
      snapshotText: message.type === 'text' ? message.text : '',
      targetName: 'Dimas Saputra',
      note: 'promosi terus',
    })
    expect(report.evidence.sentAt?.toMillis()).toBe(message.createdAt.toMillis())
  })

  it('laporan antar akun dewasa berprioritas normal', async () => {
    const { groups, moderation, store } = setup()
    const message = await messageOf(groups, 'g-basis-data', 'g-basis-data-m02')
    const id = await moderation.submitReport(rizky, {
      ...reportForMessage('g-basis-data', message, { displayName: 'Bima', accountMode: 'adult' }),
      category: 'harassment',
    })
    expect(store.read().reports.find((r) => r.id === id)?.priority).toBe('normal')
  })

  it('maks. 10 laporan per hari, berganti pukul 00.00 WIB', async () => {
    const clock = { now: NOW }
    const { groups, moderation } = setup(clock)
    const message = await messageOf(groups, 'g-basis-data', 'g-basis-data-m02')
    const input = {
      ...reportForMessage('g-basis-data', message, { displayName: 'Bima', accountMode: 'adult' }),
      category: 'spam' as const,
    }
    for (let i = 0; i < REPORT_DAILY_LIMIT; i++) await moderation.submitReport(rizky, input)
    await expectError(moderation.submitReport(rizky, input), 'quota_exceeded')
    clock.now = new Date('2026-03-11T00:00:00+07:00').getTime()
    await expect(moderation.submitReport(rizky, input)).resolves.toBeTypeOf('string')
  })

  it('menolak catatan > 500 karakter, tanpa profil, dan melaporkan diri sendiri', async () => {
    const { groups, moderation } = setup()
    const message = await messageOf(groups, 'g-basis-data', 'g-basis-data-m03')
    const mine = reportForMessage('g-basis-data', message)
    await expectError(
      moderation.submitReport(rizky, { ...mine, category: 'spam' }),
      'self_target',
    )
    const other = reportForMessage(
      'g-basis-data',
      await messageOf(groups, 'g-basis-data', 'g-basis-data-m02'),
    )
    await expectError(
      moderation.submitReport(rizky, { ...other, category: 'spam', note: 'a'.repeat(501) }),
      'note_too_long',
    )
    await expectError(
      moderation.submitReport({ uid: 'u-x', mode: null }, { ...other, category: 'spam' }),
      'limited_mode',
    )
  })
})

describe('blok', () => {
  it('blok dan buka blokir menyimpan nama terblokir', async () => {
    const { moderation } = setup()
    await moderation.block(rizky, { uid: 'u-bima', displayName: 'Bima Prakoso' })
    let blocks = await first<BlockDoc[]>((next) => moderation.watchBlocks(rizky.uid, next))
    expect(blocks).toHaveLength(1)
    expect(blocks[0]).toMatchObject({
      id: `${MOCK_ADULT_UID}_u-bima`,
      blockedUid: 'u-bima',
      blockedDisplayName: 'Bima Prakoso',
    })
    // Berarah: blok milik orang lain tidak ikut.
    expect(await first<BlockDoc[]>((next) => moderation.watchBlocks('u-bima', next))).toEqual([])
    await moderation.unblock(rizky, 'u-bima')
    blocks = await first<BlockDoc[]>((next) => moderation.watchBlocks(rizky.uid, next))
    expect(blocks).toEqual([])
  })

  it('tidak bisa memblok diri sendiri', async () => {
    const { moderation } = setup()
    await expectError(moderation.block(rizky, { uid: rizky.uid }), 'self_target')
  })
})

describe('moderator', () => {
  it('hanya moderator yang bisa memutuskan', async () => {
    const { moderation } = setup()
    await expectError(
      moderation.decide(MOCK_STUDENT_UID, 'r-contoh-3', { action: 'dismiss', reason: 'ok' }),
      'forbidden',
    )
    expect(await first<boolean>((n) => moderation.watchIsModerator(MOCK_ADULT_UID, n))).toBe(true)
    expect(await first<boolean>((n) => moderation.watchIsModerator(MOCK_STUDENT_UID, n))).toBe(
      false,
    )
  })

  it('tolak laporan wajib beralasan dan menutup laporan', async () => {
    const { moderation, store } = setup()
    await expectError(
      moderation.decide(rizky.uid, 'r-contoh-3', { action: 'dismiss', reason: '  ' }),
      'reason_required',
    )
    await moderation.decide(rizky.uid, 'r-contoh-3', { action: 'dismiss', reason: 'Bukan spam' })
    const report = store.read().reports.find((r) => r.id === 'r-contoh-3')
    expect(report?.status).toBe('dismissed')
    expect(report?.decision).toMatchObject({
      action: 'dismiss',
      reason: 'Bukan spam',
      moderatorId: rizky.uid,
    })
    expect(report?.actions).toHaveLength(1)
    await expectError(
      moderation.decide(rizky.uid, 'r-contoh-3', { action: 'dismiss', reason: 'lagi' }),
      'closed',
    )
  })

  it('hapus pesan: soft delete oleh moderator, dicatat, laporan tetap terbuka', async () => {
    const { moderation, groups, store } = setup()
    await moderation.markInReview(rizky.uid, 'r-contoh-3')
    await moderation.decide(rizky.uid, 'r-contoh-3', {
      action: 'delete_message',
      reason: 'Tautan promosi',
    })
    const message = await messageOf(groups, 'g-basis-data', 'g-basis-data-m07')
    expect(message.deletedAt).toBeDefined()
    expect(message.deletedByRole).toBe('moderator')
    expect(message.type === 'text' && message.text).toBe('')
    const report = store.read().reports.find((r) => r.id === 'r-contoh-3')
    expect(report?.status).toBe('in_review')
    expect(report?.reviewerId).toBe(rizky.uid)
    expect(report?.actions?.map((a) => a.action)).toEqual(['delete_message'])
  })

  it('bisu 24 jam: tidak bisa kirim dan gabung sampai waktunya habis', async () => {
    const clock = { now: NOW }
    const { moderation, groups, store } = setup(clock)
    await moderation.decide(rizky.uid, 'r-contoh-2', {
      action: 'sanction',
      level: 'mute_24h',
      reason: 'Uji bisu',
    })
    const sanction = store.read().sanctions[MOCK_STUDENT_UID]
    expect(sanction.level).toBe('mute_24h')
    expect(sanction.until?.toMillis()).toBe(NOW + 24 * HOUR)
    expect(sanction.history).toHaveLength(1)
    expect(sanction.reason).not.toContain('Uji bisu')
    const report = store.read().reports.find((r) => r.id === 'r-contoh-2')
    expect(report?.status).toBe('resolved')
    expect(report?.decision).toMatchObject({ action: 'sanction', level: 'mute_24h' })

    const student = groupActor(MOCK_STUDENT_UID, 'student')
    const sendError = await errorOf(groups.sendMessage(student, 'g-utbk-saintek', 'Halo'))
    expect(isGroupError(sendError, 'cannot_send')).toBe(true)
    const joinError = await errorOf(groups.joinPublicGroup(student, 'g-statistika'))
    expect(isGroupError(joinError, 'sanctioned')).toBe(true)
    const blockers = await first<JoinBlockers>((n) =>
      groups.watchJoinBlockers('g-utbk-saintek', MOCK_STUDENT_UID, n),
    )
    expect(blockers.sanction?.level).toBe('mute_24h')

    clock.now = NOW + 24 * HOUR
    await expect(groups.sendMessage(student, 'g-utbk-saintek', 'Halo lagi')).resolves.toBeTruthy()
  })

  it('menyarankan tingkat berikutnya dari riwayat; sanksi aktif yang lebih berat tetap', () => {
    const suspended = nextSanction(null, {
      uid: 'u-x',
      level: 'suspend_7d',
      publicReason: 'a',
      moderatorId: 'm',
      now: NOW,
    })
    const warned = nextSanction(suspended, {
      uid: 'u-x',
      level: 'warning',
      publicReason: 'b',
      moderatorId: 'm',
      now: NOW + HOUR,
    })
    expect(warned.level).toBe('suspend_7d')
    expect(warned.until?.toMillis()).toBe(NOW + 7 * 24 * HOUR)
    expect(warned.history.map((h) => h.level)).toEqual(['suspend_7d', 'warning'])
    const later = nextSanction(warned, {
      uid: 'u-x',
      level: 'warning',
      publicReason: 'c',
      moderatorId: 'm',
      now: NOW + 8 * 24 * HOUR,
    })
    expect(later.level).toBe('warning')
    expect(later.until).toBeUndefined()
  })
})
