import { Timestamp } from 'firebase/firestore'
import type { Session, SessionMessage, SessionParent, RsvpStatus, Attendance } from '../../types'
import { toDate } from '../../lib/date'
import type { SessionRepository } from './sessionRepository'
import type { SessionEdit, SessionInput, TimeRange } from './sessionTypes'
import {
  canCheckIn,
  canCreateSession,
  canRsvp,
  getSessionPhase,
  minute,
  validateSessionInput,
} from './sessionRules'
import * as clock from './clock'

function requireHost(s: Session, uid: string) {
  if (uid !== s.hostId) throw Error('Hanya host yang bisa melakukan ini.')
  if (s.status === 'cancelled') throw Error('Sesi sudah dibatalkan.')
}
function validate(input: SessionInput, groupCapacity: number, unchangedStart = false) {
  const errors = validateSessionInput(input, { groupCapacity, now: clock.now(), unchangedStart })
  if (Object.keys(errors).length) throw Object.assign(Error(Object.values(errors)[0]), { errors })
}
function endOf({ startAt, durationMinutes }: SessionInput) {
  return Timestamp.fromMillis(startAt.toMillis() + durationMinutes * minute)
}
function move(s: Session, uid: string, status?: RsvpStatus) {
  const goingUids = s.goingUids.filter((u) => u !== uid),
    notGoingUids = s.notGoingUids.filter((u) => u !== uid)
  if (status === 'going') goingUids.push(uid)
  if (status === 'not_going') notGoingUids.push(uid)
  if (goingUids.length > s.maxParticipants || notGoingUids.length > 100)
    throw Error('Daftar peserta penuh.')
  return { goingUids, notGoingUids }
}

/** Mengikat aturan bisnis yang sama ke penyimpanan Firestore atau memori. */
export function createSessionService(repo: SessionRepository) {
  /** Membuat sesi dan pengumuman grup opsional secara atomik, lalu mengembalikan ID sesi. */
  async function createSession(input: SessionInput) {
    const v = await repo.viewer(),
      ctx = await repo.context(input.parent)
    const group = ctx.kind === 'group' ? ctx.group : undefined
    if (!canCreateSession(v, ctx, ctx.kind === 'group' ? ctx.membership : null, group))
      throw Error('Kamu tidak punya izin membuat sesi.')
    validate(input, group?.capacity ?? 2)
    const id = repo.newId(),
      createdAt = Timestamp.fromMillis(clock.now())
    const message: SessionMessage | undefined =
      input.postToChat && group
        ? {
            id: repo.newId(),
            senderId: v.uid,
            type: 'session',
            sessionId: id,
            audience: 'all',
            createdAt,
          }
        : undefined
    const { parent, startAt, durationMinutes, minParticipants, maxParticipants, meetingLink } =
      input
    const title = input.title.trim()
    await repo.create(
      {
        id,
        parent,
        startAt,
        durationMinutes,
        minParticipants,
        maxParticipants,
        title,
        createdAt,
        topic: group?.topic ?? title,
        hostId: v.uid,
        hostDisplayName: v.displayName,
        goingUids: [v.uid],
        notGoingUids: [],
        manualMarkCount: 0,
        status: 'scheduled',
        endAt: endOf(input),
        meetStatus: meetingLink ? 'ready' : 'none',
        ...(meetingLink ? { meetingLink, meetingLinkSource: 'manual' } : {}),
        ...(message ? { announcementMessageId: message.id } : {}),
      },
      message,
    )
    return id
  }
  /** Mengubah field yang diizinkan dan memeriksa kapasitas terhadap RSVP terbaru. null menghapus link manual. */
  async function updateSession(id: string, edit: SessionEdit) {
    const { uid } = await repo.viewer()
    return repo.change(id, undefined, (s, _existing, capacity) => {
      requireHost(s, uid)
      const link = edit.meetingLink === undefined ? s.meetingLink : (edit.meetingLink ?? undefined)
      if (
        edit.meetingLink !== undefined &&
        (s.meetingLinkSource === 'google_meet' || s.meetStatus === 'creating')
      )
        throw Error('Tautan ini dikelola Google Calendar.')
      const fields = {
        title: edit.title?.trim() ?? s.title,
        startAt: edit.startAt ?? s.startAt,
        durationMinutes: edit.durationMinutes ?? s.durationMinutes,
        minParticipants: edit.minParticipants ?? s.minParticipants,
        maxParticipants: edit.maxParticipants ?? s.maxParticipants,
      }
      const input = { ...fields, parent: s.parent, meetingLink: link }
      validate(input, capacity, fields.startAt.isEqual(s.startAt))
      if (fields.maxParticipants < s.goingUids.length)
        throw Error('Jumlah maksimal kurang dari jumlah peserta yang ikut.')
      const patch: Partial<Session> = { ...fields, endAt: endOf(input) }
      if (edit.meetingLink !== undefined) {
        patch.meetingLink = link || undefined
        patch.meetingLinkSource = link ? 'manual' : undefined
        patch.meetStatus = link ? 'ready' : 'none'
      }
      return { patch }
    })
  }
  /** Membatalkan sesi tanpa menghapus riwayat. */
  async function cancelSession(id: string) {
    const { uid } = await repo.viewer()
    return repo.change(id, undefined, (s) => {
      requireHost(s, uid)
      return { patch: { status: 'cancelled' } }
    })
  }
  async function respond(id: string, status?: RsvpStatus) {
    const { uid } = await repo.viewer()
    return repo.change(id, undefined, (s) => {
      const result = canRsvp(s, uid, clock.now())
      if (result === 'full' && status === 'going') throw Error('Sesi penuh.')
      if (result === 'closed' || result === 'cancelled') throw Error('RSVP sudah ditutup.')
      return { patch: move(s, uid, status) }
    })
  }
  /** Memindahkan pilihan RSVP akun aktif dalam transaksi. */
  async function rsvp(id: string, status: RsvpStatus) {
    return respond(id, status)
  }
  /** Menghapus pilihan RSVP sebelum sesi dimulai. */
  async function clearRsvp(id: string) {
    return respond(id)
  }
  async function attend(id: string, target?: string) {
    const v = await repo.viewer(),
      uid = target ?? v.uid
    return repo.change(id, uid, (s, existing, _capacity, name) => {
      if (target !== undefined) {
        requireHost(s, v.uid)
        if (!name) throw Error('Peserta tidak ditemukan.')
        if (target === v.uid || s.manualMarkCount >= 2)
          throw Error('Host hanya bisa menandai dua peserta lain.')
      }
      const now = clock.now(),
        result = canCheckIn(s, uid, now, existing)
      if (result !== 'ok')
        throw Error(
          {
            already: 'Kamu sudah check-in.',
            cancelled: 'Sesi sudah dibatalkan.',
            full: 'Sesi penuh.',
            too_early: 'Check-in belum dibuka.',
            too_late: 'Check-in sudah ditutup.',
          }[result],
        )
      const patch: Partial<Session> = move(s, uid, 'going')
      if (target !== undefined) patch.manualMarkCount = s.manualMarkCount + 1
      return {
        patch,
        attendance: {
          uid,
          displayName: name ?? v.displayName,
          checkedInAt: Timestamp.fromMillis(now),
          method: target === undefined ? 'button' : 'manual',
          confirmedUids: [],
        },
      }
    })
  }
  /** Check-in mandiri, sekaligus mengambil kursi bila belum RSVP. */
  async function checkIn(id: string) {
    return attend(id)
  }
  /** Host menandai anggota lain, maksimal dua kali per sesi. */
  async function markManual(id: string, uid: string) {
    return attend(id, uid)
  }
  /** Mengonfirmasi peserta lain pada dokumen sendiri selama 24 jam setelah selesai. */
  async function confirmAttendance(
    id: string,
    confirmedUids: string[],
    topicFeedback?: Attendance['topicFeedback'],
  ) {
    const { uid } = await repo.viewer()
    return repo.confirm(id, uid, (s, records) => {
      const now = clock.now()
      if (getSessionPhase(s, now) !== 'confirming')
        throw Error('Konfirmasi tidak tersedia saat ini.')
      const present = new Set(records.map((a) => a.uid))
      if (!present.delete(uid)) throw Error('Kamu belum check-in.')
      return {
        confirmedUids: [...new Set(confirmedUids)].filter((u) => present.has(u)),
        confirmedAt: Timestamp.fromMillis(now),
        ...(topicFeedback ? { topicFeedback } : {}),
      }
    })
  }
  /** Ringkasan sesi aktif untuk cekJadwalSesi, rentang mulai inklusif dan akhir eksklusif. */
  async function listSessionsForAgent(parent: SessionParent, { from, to }: TimeRange) {
    const rows = await repo.list({ parent, from: toDate(from).getTime(), to: toDate(to).getTime() })
    return rows
      .filter((s) => s.status === 'scheduled')
      .map(({ id, title, startAt, endAt, goingUids, minParticipants, maxParticipants }) => ({
        id,
        title,
        startAt,
        endAt,
        goingCount: goingUids.length,
        minParticipants,
        maxParticipants,
      }))
  }
  return {
    createSession,
    updateSession,
    cancelSession,
    rsvp,
    clearRsvp,
    checkIn,
    markManual,
    confirmAttendance,
    listSessionsForAgent,
  }
}
