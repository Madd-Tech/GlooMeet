import type { Group, GroupMember, Message } from '../../types'
import type { ReportSubject } from './types'

/** Teks yang bisa dijadikan cuplikan bukti dari berbagai jenis pesan. */
export function messageText(message: Message): string | undefined {
  switch (message.type) {
    case 'text':
    case 'glooai':
      return message.text
    case 'poll':
      return `[Polling] ${message.question}`
    case 'quiz':
      return `[Kuis] ${message.title}`
    case 'meetup':
      return `[Usulan ketemuan] ${message.placeName}${message.note ? ` · ${message.note}` : ''}`
    default:
      return undefined
  }
}

/**
 * Laporan atas pesan grup. Bukti diisi otomatis: grup, id pesan, cuplikan teks,
 * nama pengirim, dan waktu kirim.
 *
 * @param sender Dokumen anggota pengirim, bila masih anggota (untuk mode akun).
 */
export function reportForMessage(
  groupId: string,
  message: Message & { id: string },
  sender?: Pick<GroupMember, 'displayName' | 'accountMode'>,
): ReportSubject {
  const name = sender?.displayName ?? message.senderDisplayName ?? 'Mantan anggota'
  return {
    target: { kind: 'groupMessage', groupId, messageId: message.id },
    name,
    reportedUid: message.senderId,
    reportedMode: sender?.accountMode,
    evidence: {
      groupId,
      messageId: message.id,
      snapshotText: messageText(message),
      targetName: name,
      sentAt: message.createdAt,
    },
  }
}

/** Laporan atas anggota dari daftar anggota grup. */
export function reportForMember(
  groupId: string,
  member: Pick<GroupMember, 'uid' | 'displayName' | 'accountMode'>,
): ReportSubject {
  return {
    target: { kind: 'user', uid: member.uid },
    name: member.displayName,
    reportedUid: member.uid,
    reportedMode: member.accountMode,
    evidence: { groupId, targetName: member.displayName },
  }
}

/** Laporan atas grup (nama, deskripsi, atau aktivitasnya). */
export function reportForGroup(group: Pick<Group, 'name'> & { id: string }): ReportSubject {
  return {
    target: { kind: 'group', groupId: group.id },
    name: group.name,
    evidence: { groupId: group.id, targetName: group.name },
  }
}
