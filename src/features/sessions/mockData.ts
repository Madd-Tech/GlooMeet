import { Timestamp } from 'firebase/firestore'
import type { Attendance, Session } from '../../types'
import type { Viewer, SessionGroup } from './sessionTypes'
import { minute } from './sessionRules'
import { seedTime } from './clock'

export function mockData(viewer: Viewer, base = seedTime) {
  const at = (minutes: number) => Timestamp.fromMillis(base + minutes * minute)
  const peer = { ...viewer, uid: 'contoh-laras', displayName: 'Laras Awan' }
  const friend = { ...viewer, uid: 'contoh-bayu', displayName: 'Bayu Pijar' }
  const group: SessionGroup = {
    id: 'contoh',
    capacity: 8,
    topic: 'Matematika',
    ownerId: viewer.uid,
  }
  const sessions = new Map<string, Session>()
  const attendance = new Map<string, Map<string, Attendance>>()
  function add(id: string, title: string, offset: number, extra: Partial<Session> = {}) {
    sessions.set(id, {
      id,
      title,
      parent: { kind: 'group', id: group.id },
      topic: group.topic,
      hostId: viewer.uid,
      hostDisplayName: viewer.displayName,
      manualMarkCount: 0,
      startAt: at(offset),
      endAt: at(offset + 60),
      durationMinutes: 60,
      createdAt: at(-5000),
      status: 'scheduled',
      meetStatus: 'none',
      minParticipants: 2,
      maxParticipants: group.capacity,
      goingUids: [viewer.uid, peer.uid],
      notGoingUids: [],
      ...extra,
    })
    const records = new Map<string, Attendance>()
    if (offset <= 0)
      for (const person of [peer, viewer]) {
        if (offset === -20 && person === viewer) continue
        records.set(person.uid, {
          uid: person.uid,
          displayName: person.displayName,
          method: 'button',
          checkedInAt: at(offset),
          confirmedUids: offset <= -60 && person === peer ? [viewer.uid] : [],
          ...(offset <= -60 && person === peer ? { confirmedAt: at(offset + 61) } : {}),
        })
      }
    attendance.set(id, records)
  }
  add('contoh', 'Persiapan Aljabar', 10)
  add('aktif', 'Diskusi Struktur Data', -20)
  add('konfirmasi', 'Latihan Bahasa Inggris', -120)
  add('lampau', 'Review Statistika', -2940)
  add('pekan-depan', 'Dasar Pemrograman', 7 * 1440)
  add('penuh', 'Pembahasan Kalkulus', 90, { maxParticipants: 2 })
  add('batal', 'Diskusi Ekonomi', 180, { status: 'cancelled' })
  return { sessions, attendance, group, people: [viewer, peer, friend] }
}
