import {
  AlarmClock,
  Bell,
  CalendarClock,
  CalendarX,
  Heart,
  MessageCircle,
  MessagesSquare,
  ShieldAlert,
  Sparkles,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { Notification, NotificationType } from '../../types'

export type Notice = Omit<Notification, 'type' | 'read'> & {
  type: NotificationType
  read?: boolean
}
export interface Presentation {
  icon: LucideIcon
  text: string
  to: string
  action?: () => Promise<void>
}
type Renderer = (item: Notice) => Presentation
const path = (value?: string) => encodeURIComponent(value ?? '')
/** Semua teks dan tautan ditentukan klien. Tambahkan renderer untuk setiap jenis baru. */
export const notificationRenderers: Record<NotificationType, Renderer> = {
  chat_request: () => ({
    icon: UserPlus,
    text: 'Kamu menerima permintaan pesan.',
    to: '/pesan?tab=permintaan',
  }),
  chat_request_accepted: ({ ref }) => ({
    icon: MessageCircle,
    text: 'Permintaan pesan kamu diterima.',
    to: '/pesan/' + path(ref.chatId),
  }),
  group_join_result: ({ ref, result }) => ({
    icon: Users,
    text:
      result === 'accepted'
        ? 'Kamu diterima di grup.'
        : 'Permintaan bergabung kamu belum diterima.',
    to: '/grup/' + path(ref.groupId),
  }),
  sanction: () => ({
    icon: ShieldAlert,
    text: 'Ada pembaruan tentang status akun kamu.',
    to: '/profil',
  }),
  session_cancelled: () => ({
    icon: CalendarX,
    text: 'Sesi belajar kamu dibatalkan.',
    to: '/jadwal',
  }),
  session_updated: ({ ref }) => ({
    icon: CalendarClock,
    text: 'Jadwal sesi belajar kamu berubah.',
    to: '/jadwal?sesi=' + path(ref.sessionId),
  }),
  approval_pending: ({ ref }) => ({
    icon: Sparkles,
    text: 'GlooAI menunggu persetujuan admin.',
    to: '/grup/' + path(ref.groupId) + '/chat',
  }),
  affinity_progress: ({ fromUid }) => ({
    icon: Heart,
    text: 'Afinitas belajar kamu bertambah.',
    to: '/afinitas/' + path(fromUid),
  }),
  affinity_special: ({ fromUid }) => ({
    icon: Heart,
    text: 'Kamu mencapai afinitas spesial!',
    to: '/afinitas/' + path(fromUid),
  }),
  session_reminder: ({ ref }) => ({
    icon: AlarmClock,
    text: 'Sesi belajar kamu segera dimulai.',
    to: '/jadwal?sesi=' + path(ref.sessionId),
  }),
  thread_reply: ({ ref }) => ({
    icon: MessagesSquare,
    text: 'Ada balasan di utas yang kamu ikuti.',
    to: '/grup/' + path(ref.groupId) + '/utas/' + path(ref.threadId),
  }),
  group_join_request: ({ ref }) => ({
    icon: Bell,
    text: 'Ada permintaan bergabung ke grup kamu.',
    to: '/grup/' + path(ref.groupId) + '/pengaturan',
  }),
}
