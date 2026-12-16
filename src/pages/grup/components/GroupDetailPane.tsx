import { useRef, useState, type ReactNode } from 'react'
import { Clock, Flag, Lock, MoreHorizontal } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../../../components/layout'
import { Avatar, Button, Chip, IconButton, Sheet, Skeleton } from '../../../components/ui'
import {
  GroupError,
  groupErrorMessage,
  LEVEL_LABEL,
  memberCountLabel,
  useGroupActions,
  useGroupMembers,
  useJoinState,
  type GroupDoc,
  type GroupMemberDoc,
  type JoinAction,
} from '../../../features/groups'
import { useAuth, useIsLimitedMode } from '../../../features/auth'
import {
  ReportSheet,
  reportForGroup,
  reportForMember,
  type ReportSubject,
} from '../../../features/moderation'
import type { GroupRole } from '../../../types'
import { formatRelatif, formatTanggal } from '../../../lib/date'
import { GroupMenuSheet, LeaveGroupSheet } from './GroupMenuSheets'
import { JoinConfirmSheet, JoinRequestSheet } from './JoinSheets'
import { UpcomingSessionsSlot } from './UpcomingSessionsSlot'

const ROLE_LABEL: Record<GroupRole, string> = {
  owner: 'Pemilik',
  admin: 'Admin',
  member: 'Anggota',
}
const ROLE_ORDER: Record<GroupRole, number> = { owner: 0, admin: 1, member: 2 }

export interface GroupDetailPaneProps {
  groupId: string
  /** 'page' = halaman /grup/:grupId (dengan tombol kembali); 'pane' = panel kanan Jelajah. */
  variant?: 'page' | 'pane'
}

type SheetName = 'join' | 'request' | 'menu' | 'leave' | 'members' | null

/**
 * Isi Detail Grup: info grup, anggota, sesi mendatang, dan tombol bergabung yang
 * mengikuti `canJoinGroup()`. Dipakai halaman Detail Grup dan panel kanan Jelajah.
 */
export function GroupDetailPane({ groupId, variant = 'page' }: GroupDetailPaneProps) {
  const navigate = useNavigate()
  const actions = useGroupActions()
  const { group, action, membership, loading, error } = useJoinState(groupId)
  const [sheet, setSheet] = useState<SheetName>(null)
  const [report, setReport] = useState<ReportSubject | null>(null)
  const limited = useIsLimitedMode()
  const [notice, setNotice] = useState<string | null>(null)
  const noticeTimer = useRef<number | undefined>(undefined)

  function flash(text: string) {
    setNotice(text)
    window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), 3000)
  }

  async function copyLink() {
    setSheet(null)
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/grup/${groupId}`)
      flash('Link grup disalin.')
    } catch {
      flash('Link belum bisa disalin. Coba lagi.')
    }
  }

  const menuButton = (
    <IconButton
      label="Menu grup"
      icon={<MoreHorizontal aria-hidden />}
      onClick={() => setSheet('menu')}
      disabled={!group}
    />
  )

  const header =
    variant === 'page' ? (
      <PageHeader
        title="Detail grup"
        back
        backFallback="/grup"
        backLabel="Kembali ke Jelajah grup"
        actions={group ? menuButton : undefined}
      />
    ) : null

  if (loading) {
    return (
      <div className="flex flex-col">
        {header}
        <div aria-busy className="flex flex-col gap-4 px-4 pt-2">
          <span className="sr-only">Memuat detail grup…</span>
          <span className="flex items-center gap-3.5">
            <Skeleton className="size-14 rounded-tile" />
            <span className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-3.5 w-1/2" />
            </span>
          </span>
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-12 w-full rounded-pill" />
          <Skeleton className="h-24 w-full rounded-card" />
        </div>
      </div>
    )
  }

  if (error && !group) {
    return (
      <div className="flex flex-col">
        {header}
        <StateMessage
          title="Grup belum bisa dimuat"
          text="Periksa koneksi internetmu, lalu coba lagi."
          action={
            <Button variant="secondary" onClick={() => navigate(0)}>
              Coba lagi
            </Button>
          }
        />
      </div>
    )
  }

  if (!group) {
    return (
      <div className="flex flex-col">
        {header}
        <StateMessage
          title="Grup tidak tersedia"
          text="Grup ini mungkin sudah dihapus, atau tidak bisa kamu lihat dengan akunmu."
          action={
            <Button variant="secondary" to="/grup">
              Ke Jelajah grup
            </Button>
          }
        />
      </div>
    )
  }

  const left = Math.max(0, group.capacity - group.memberCount)
  const percent = Math.min(100, Math.round((group.memberCount / group.capacity) * 100))

  return (
    <div className="@container flex min-h-svh flex-col md:min-h-0">
      {header}
      <div className="flex flex-1 flex-col gap-5 px-4 pt-1 pb-6 md:flex-none @2xl:grid @2xl:grid-cols-2 @2xl:items-start">
        <section className="flex min-w-0 flex-col gap-3 @2xl:row-span-2 @2xl:rounded-card @2xl:bg-surface @2xl:p-5">
          <div className="flex items-center gap-3.5">
            <span aria-hidden>
              <Avatar name={group.name} size="lg" shape="rounded" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <h2 className="m-0 font-display text-title font-semibold wrap-anywhere">
                {group.name}
              </h2>
              <span className="num text-caption text-muted">
                Dibuat {formatTanggal(group.createdAt)}
              </span>
            </span>
            {variant === 'pane' && menuButton}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Chip className="max-w-full whitespace-normal wrap-anywhere">{group.topic}</Chip>
            <Chip>{LEVEL_LABEL[group.targetLevel]}</Chip>
            <Chip icon={group.visibility === 'private' ? <Lock aria-hidden /> : undefined}>
              {group.visibility === 'private' ? 'Privat' : 'Publik'}
            </Chip>
            {group.studentOnly && <Chip variant="student" />}
          </div>
          <span className="num flex items-center gap-1.5 text-caption text-muted">
            <Clock aria-hidden className="size-3.5" />
            Aktif {formatRelatif(group.lastActivityAt)}
          </span>
          <div className="flex flex-col gap-1.5">
            <span className="num flex justify-between text-small font-medium">
              <span>{memberCountLabel(group)}</span>
              <span className="text-muted">{left > 0 ? `${left} tempat tersisa` : 'Penuh'}</span>
            </span>
            <span aria-hidden className="block h-1.5 overflow-hidden rounded-pill bg-track">
              <span className="block h-full rounded-pill bg-acc" style={{ width: `${percent}%` }} />
            </span>
          </div>

          {notice && (
            <p role="status" className="m-0 text-small text-muted">
              {notice}
            </p>
          )}
        </section>

        <section aria-labelledby={`tentang-${group.id}`} className="flex flex-col gap-2">
          <h3 id={`tentang-${group.id}`} className="m-0 font-display text-title font-medium">
            Tentang grup
          </h3>
          <p className="m-0 text-body whitespace-pre-line wrap-anywhere">
            {group.description || 'Pemilik grup belum menulis deskripsi.'}
          </p>
        </section>

        <MembersSection
          group={group}
          isMember={membership.isMember}
          onShowAll={() => setSheet('members')}
        />

        <div className="min-w-0 @2xl:col-span-2">
          <UpcomingSessionsSlot groupId={group.id} />
        </div>
      </div>

      {action && (
        <div className="action-dock border-0 bg-transparent shadow-none @2xl:ml-auto @2xl:w-full @2xl:max-w-sm">
          <JoinActionBlock
            action={action}
            group={group}
            onOpen={(name) => setSheet(name)}
            onCancelRequest={() => actions.cancelJoinRequest(group.id)}
          />
        </div>
      )}
      <JoinConfirmSheet
        open={sheet === 'join'}
        onClose={() => setSheet(null)}
        groupName={group.name}
        onConfirm={() => actions.joinPublicGroup(group.id)}
        onJoined={() => navigate(`/grup/${group.id}/chat`)}
      />
      <JoinRequestSheet
        open={sheet === 'request'}
        onClose={() => setSheet(null)}
        groupName={group.name}
        onSend={(message) => actions.requestToJoin(group.id, message || undefined)}
      />
      <GroupMenuSheet
        open={sheet === 'menu'}
        onClose={() => setSheet(null)}
        groupId={group.id}
        canOpenSettings={membership.isAdmin}
        isMember={membership.isMember}
        onCopyLink={copyLink}
        onLeave={() => setSheet('leave')}
        onReport={
          limited
            ? undefined
            : () => {
                setSheet(null)
                setReport(reportForGroup(group))
              }
        }
      />
      <LeaveGroupSheet
        open={sheet === 'leave'}
        onClose={() => setSheet(null)}
        groupId={group.id}
        groupName={group.name}
        isOwner={membership.isOwner}
        onLeave={() => actions.leaveGroup(group.id)}
      />
      {membership.isMember && (
        <MembersSheet
          open={sheet === 'members'}
          onClose={() => setSheet(null)}
          groupId={group.id}
          onReport={(member) => {
            setSheet(null)
            setReport(reportForMember(group.id, member))
          }}
        />
      )}
      <ReportSheet subject={report} onClose={() => setReport(null)} />
    </div>
  )
}

function StateMessage({ title, text, action }: { title: string; text: string; action: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <h2 className="m-0 text-title font-semibold">{title}</h2>
      <p className="m-0 text-small text-muted">{text}</p>
      {action}
    </div>
  )
}

const BLOCKED_TEXT = {
  banned: groupErrorMessage(new GroupError('banned')),
  sanctioned: groupErrorMessage(new GroupError('sanctioned')),
  student_only: groupErrorMessage(new GroupError('student_only')),
  no_profile: 'Lengkapi profilmu dulu untuk bergabung ke grup.',
} as const

function JoinActionBlock({
  action,
  group,
  onOpen,
  onCancelRequest,
}: {
  action: JoinAction
  group: GroupDoc
  onOpen: (sheet: 'join' | 'request') => void
  onCancelRequest: () => Promise<void>
}) {
  const [cancelling, setCancelling] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function cancel() {
    if (cancelling) return
    setCancelling(true)
    setError(null)
    try {
      await onCancelRequest()
    } catch (e) {
      setError(groupErrorMessage(e))
    } finally {
      setCancelling(false)
    }
  }

  switch (action.kind) {
    case 'member':
      return (
        <Button fullWidth to={`/grup/${group.id}/chat`}>
          Buka chat
        </Button>
      )
    case 'join':
      return (
        <Button fullWidth onClick={() => onOpen('join')}>
          Gabung grup
        </Button>
      )
    case 'request':
      return (
        <Button fullWidth onClick={() => onOpen('request')}>
          Minta bergabung
        </Button>
      )
    case 'full':
      return (
        <Button fullWidth disabled>
          Grup penuh
        </Button>
      )
    case 'verify':
      return (
        <Button fullWidth to="/cek-email">
          Verifikasi email untuk bergabung
        </Button>
      )
    case 'pending':
      return (
        <div
          role="status"
          className="flex flex-col items-center gap-1 rounded-tile bg-surface p-3 text-center"
        >
          <Chip variant="student" icon={<Clock aria-hidden />}>
            Permintaan terkirim
          </Chip>
          <span className="text-caption text-muted">
            Menunggu persetujuan admin. Kami kabari lewat notifikasi kalau sudah disetujui.
          </span>
          <Button variant="link" size="sm" loading={cancelling} onClick={cancel}>
            Batalkan permintaan
          </Button>
          {error && (
            <span role="alert" className="text-small text-err">
              {error}
            </span>
          )}
        </div>
      )
    case 'blocked':
      return (
        <p className="m-0 rounded-tile bg-surface p-3 text-small">{BLOCKED_TEXT[action.reason]}</p>
      )
  }
}

function MembersSection({
  group,
  isMember,
  onShowAll,
}: {
  group: GroupDoc
  isMember: boolean
  onShowAll: () => void
}) {
  const { members, loading } = useGroupMembers(isMember ? group.id : undefined)
  const headingId = `anggota-${group.id}`

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h3 id={headingId} className="m-0 text-title font-semibold">
        Anggota
      </h3>
      {!isMember ? (
        <p className="m-0 text-small text-muted">
          <span className="num font-medium text-ink">{group.memberCount} anggota</span>. Daftar
          anggota terlihat setelah kamu bergabung.
        </p>
      ) : loading ? (
        <Skeleton className="h-10 w-48 rounded-pill" />
      ) : (
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="flex -space-x-2">
            {sortMembers(members)
              .slice(0, 5)
              .map((m) => (
                <Avatar
                  key={m.uid}
                  name={m.displayName}
                  src={m.photoURL}
                  size="sm"
                  className="ring-2 ring-bg rounded-pill"
                />
              ))}
          </span>
          <Button variant="link" size="sm" onClick={onShowAll}>
            Lihat semua {members.length} anggota
          </Button>
        </div>
      )}
    </section>
  )
}

function sortMembers(members: GroupMemberDoc[]) {
  return [...members].sort(
    (a, b) =>
      ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.displayName.localeCompare(b.displayName, 'id'),
  )
}

function MembersSheet({
  open,
  onClose,
  groupId,
  onReport,
}: {
  open: boolean
  onClose: () => void
  groupId: string
  onReport: (member: GroupMemberDoc) => void
}) {
  const { members } = useGroupMembers(open ? groupId : undefined)
  const me = useAuth().firebaseUser?.uid
  return (
    <Sheet open={open} onClose={onClose} title="Anggota grup">
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {sortMembers(members).map((m) => (
          <li key={m.uid} className="flex min-h-11 items-center gap-3">
            <span aria-hidden>
              <Avatar name={m.displayName} src={m.photoURL} size="sm" />
            </span>
            <span className="flex-1 text-body">{m.displayName}</span>
            <span className="text-caption text-muted">{ROLE_LABEL[m.role]}</span>
            {m.uid !== me ? (
              <IconButton
                label={`Laporkan ${m.displayName}`}
                icon={<Flag aria-hidden />}
                onClick={() => onReport(m)}
              />
            ) : (
              <span aria-hidden className="w-11" />
            )}
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
