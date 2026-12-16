import { GroupError } from './groupErrors'
import type { GroupRole } from '../../types'
import { isValidCapacity, canChangeRole, canRemoveMember, canTransferOwnership } from './groupRules'

export function memberOptions(role: GroupRole, target: GroupRole) {
  const options: ('promote' | 'demote' | 'transfer' | 'remove')[] = []
  if (canChangeRole(role, target)) options.push(target === 'admin' ? 'demote' : 'promote')
  if (canTransferOwnership(role) && target !== 'owner') options.push('transfer')
  if (canRemoveMember(role, target)) options.push('remove')
  return options
}

export const NOTE_WORD_LIMIT = 500
export function countWords(text: string) {
  return text.match(/\S+/gu)?.length ?? 0
}

/** undefined membiarkan catatan tetap, teks kosong menghapusnya. */
export function cleanNote(text?: string) {
  if (text === undefined) return
  if (countWords(text) > NOTE_WORD_LIMIT) throw new GroupError('note_too_long')
  return text.trim()
}

export function capacityError(value: number, memberCount: number) {
  if (isValidCapacity(value, memberCount)) return
  if (!isValidCapacity(value)) return 'Masukkan bilangan bulat dari 2 sampai 100.'
  return 'Kapasitas minimal ' + memberCount + ' karena saat ini ada ' + memberCount + ' anggota.'
}
