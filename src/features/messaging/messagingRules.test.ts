import { describe, expect, it } from 'vitest'
import {
  canManageThread,
  canReplyInThread,
  canStartThread,
  threadTitleFromText,
} from './messagingRules'
import { Timestamp } from 'firebase/firestore'

const member = { role: 'member' as const }
const muted = { level: 'mute_24h' as const, until: Timestamp.fromMillis(100) }
describe('Judul utas', () => {
  it('menghapus mention dan merapikan spasi', () => {
    expect(threadTitleFromText(' @GlooAI   Bantu\n aku 😊 ')).toBe('Bantu aku 😊')
    expect(threadTitleFromText('@GlooAI')).toBe('Utas tanpa judul')
  })
  it('memotong pada batas kata tanpa merusak emoji', () => {
    const prefix = '😊'.repeat(60)
    expect(threadTitleFromText(prefix + ' lanjut')).toBe(prefix + '…')
    expect(threadTitleFromText('Bahas ' + 'a'.repeat(60))).toBe('Bahas…')
  })
})
describe('Izin utas', () => {
  it('hanya menerima induk teks atau GlooAI yang tersedia', () => {
    for (const type of ['text', 'glooai'] as const)
      expect(canStartThread({ type }, member, null, 0)).toBe(true)
    for (const msg of [
      { type: 'quiz' },
      { type: 'text', deletedAt: Timestamp.now() },
      { type: 'text', threadId: 't' },
    ] as const)
      expect(canStartThread(msg, member, null, 0)).toBe(false)
  })
  it('memeriksa keanggotaan dan sanksi hingga waktu berakhir', () => {
    for (const check of [
      canStartThread.bind(null, { type: 'text' }),
      canReplyInThread.bind(null, { status: 'active' }),
    ]) {
      expect(check(null, null, 0)).toBe(false)
      expect(check(member, muted, 99)).toBe(false)
      expect(check(member, muted, 100)).toBe(true)
    }
    expect(canReplyInThread({ status: 'resolved' }, member, null, 100)).toBe(false)
  })
  it('membatasi pengelolaan untuk pembuat aktif, admin dan pemilik', () => {
    const t = { createdBy: 'a' }
    expect(canManageThread(t, 'a', null)).toBe(false)
    expect(canManageThread(t, 'b', 'member')).toBe(false)
    expect(canManageThread(t, 'a', 'member')).toBe(true)
    expect(canManageThread(t, 'b', 'admin')).toBe(true)
    expect(canManageThread(t, 'b', 'owner')).toBe(true)
  })
})
