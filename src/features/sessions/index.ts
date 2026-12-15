import { repository } from './repository'
import { createSessionService } from './sessionService'
export * from './sessionRules'
export type * from './sessionTypes'
export { registerConfirmationExtension } from './confirmationExtension'
export { useSession } from './useSession'
export { useMyAttendance } from './useMyAttendance'
export { useSessionAttendance } from './useSessionAttendance'
export { useMySessions } from './useMySessions'
export { useUpcomingSessions } from './useUpcomingSessions'
export { useSessionPhase } from './useSessionPhase'

const service = () => createSessionService(repository())
/** Buat sesi beserta pengumuman opsional. Mengembalikan ID sesi. */
export const createSession: ReturnType<typeof service>['createSession'] = (...args) =>
  service().createSession(...args)
/** Ubah detail sesi sebagai host. */
export const updateSession: ReturnType<typeof service>['updateSession'] = (...args) =>
  service().updateSession(...args)
/** Batalkan sesi sebagai host. */
export const cancelSession: ReturnType<typeof service>['cancelSession'] = (...args) =>
  service().cancelSession(...args)
/** Pilih ikut atau tidak ikut sebelum sesi dimulai. */
export const rsvp: ReturnType<typeof service>['rsvp'] = (...args) => service().rsvp(...args)
/** Hapus RSVP akun aktif. */
export const clearRsvp: ReturnType<typeof service>['clearRsvp'] = (...args) =>
  service().clearRsvp(...args)
/** Catat kehadiran akun aktif. */
export const checkIn: ReturnType<typeof service>['checkIn'] = (...args) =>
  service().checkIn(...args)
/** Tandai kehadiran peserta lain sebagai host. */
export const markManual: ReturnType<typeof service>['markManual'] = (...args) =>
  service().markManual(...args)
/** Simpan konfirmasi sendiri beserta tulisan extension dalam satu batch Firestore. */
export const confirmAttendance: ReturnType<typeof service>['confirmAttendance'] = (...args) =>
  service().confirmAttendance(...args)
/** Baca ringkasan sesi terjadwal untuk GlooAI dalam rentang [from, to). */
export const listSessionsForAgent: ReturnType<typeof service>['listSessionsForAgent'] = (...args) =>
  service().listSessionsForAgent(...args)
