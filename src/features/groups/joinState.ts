import type { Group, JoinRequestStatus } from '../../types'
import { canJoinGroup, type GroupViewer, type JoinContext } from './groupRules'

/** Alasan tombol bergabung tidak ditampilkan (cukup keterangan singkat). */
export type JoinBlockReason = 'banned' | 'sanctioned' | 'student_only' | 'no_profile'

/**
 * Tombol aksi utama di Detail Grup:
 * - `member` → "Buka chat"
 * - `join` → "Gabung grup" (grup publik)
 * - `request` → "Minta bergabung" (grup privat)
 * - `pending` → "Menunggu persetujuan admin" + "Batalkan permintaan"
 * - `full` → tombol nonaktif "Grup penuh"
 * - `verify` → "Verifikasi email untuk bergabung" (mode terbatas)
 * - `blocked` → keterangan tanpa tombol
 */
export type JoinAction =
  | { kind: 'member' }
  | { kind: 'join' }
  | { kind: 'request' }
  | { kind: 'pending' }
  | { kind: 'full' }
  | { kind: 'verify' }
  | { kind: 'blocked'; reason: JoinBlockReason }

export interface JoinActionInput extends Omit<JoinContext, 'memberCount'> {
  joinRequestStatus: JoinRequestStatus | null
}

/** Keadaan tombol bergabung, mengikuti `canJoinGroup()`. Fungsi murni. */
export function joinAction(
  viewer: GroupViewer,
  group: Pick<Group, 'visibility' | 'studentOnly' | 'capacity' | 'memberCount'>,
  input: JoinActionInput,
): JoinAction {
  if (input.isMember) return { kind: 'member' }
  // Permintaan yang sudah terkirim tetap bisa dibatalkan walau grup keburu penuh.
  if (input.joinRequestStatus === 'pending') return { kind: 'pending' }
  const check = canJoinGroup(viewer, group, { ...input, memberCount: group.memberCount })
  switch (check) {
    case 'ok':
      return { kind: group.visibility === 'public' ? 'join' : 'request' }
    case 'already_member':
      return { kind: 'member' }
    case 'full':
      return { kind: 'full' }
    case 'limited_mode':
      return viewer.limited ? { kind: 'verify' } : { kind: 'blocked', reason: 'no_profile' }
    default:
      return { kind: 'blocked', reason: check }
  }
}
