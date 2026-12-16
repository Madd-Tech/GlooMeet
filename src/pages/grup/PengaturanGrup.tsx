import { useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout'
import { Button, Skeleton } from '../../components/ui'
import { isMockAuth } from '../../features/auth'
import {
  canEditSettings,
  useGroup,
  useGroupMembers,
  useGroupSettings,
  useMyMembership,
  type GroupDoc,
  type GroupMemberDoc,
} from '../../features/groups'
import { GroupInfoForm } from './settings/GroupInfoForm'
import { MemberManagement } from './settings/MemberManagement'

export default function PengaturanGrup() {
  const { grupId = '' } = useParams()
  const [attempt, setAttempt] = useState(0)
  return (
    <SettingsAccess
      key={grupId + ':' + attempt}
      id={grupId}
      retry={() => setAttempt((n) => n + 1)}
    />
  )
}

function Loading() {
  return (
    <div aria-busy className="flex flex-col gap-4 px-4">
      <span className="sr-only">Memuat pengaturan grup…</span>
      <Skeleton className="h-20 rounded-card" />
      <Skeleton className="h-48 rounded-card" />
      <Skeleton className="h-32 rounded-card" />
    </div>
  )
}

function Retry({ retry }: { retry: () => void }) {
  return (
    <div className="px-4">
      <p role="alert">Pengaturan belum bisa dimuat. Periksa koneksi kamu.</p>
      <Button onClick={retry}>Coba lagi</Button>
    </div>
  )
}

function SettingsAccess({ id, retry }: { id: string; retry: () => void }) {
  const membership = useMyMembership(id)
  const { group, loading, error } = useGroup(id)
  const detail = '/grup/' + id
  const { member } = membership
  const allowed = member && canEditSettings(member.role)
  const role = member?.role === 'owner' ? 'pemilik' : 'admin'
  if (!membership.loading && !membership.error && !allowed)
    return (
      <Navigate
        replace
        to={detail}
        state={{ notice: 'Hanya pemilik dan admin yang bisa membuka pengaturan grup.' }}
      />
    )
  return (
    <>
      <PageHeader
        title="Pengaturan grup"
        back
        backFallback={detail}
        className={isMockAuth ? 'pt-8' : undefined}
        subtitle={allowed && group ? group.name + ' · kamu ' + role : undefined}
      />
      {membership.error || error ? (
        <Retry retry={retry} />
      ) : membership.loading || loading ? (
        <Loading />
      ) : !group || !member ? (
        <Navigate replace to={detail} />
      ) : (
        <Settings key={member.uid} group={group} me={member} role={role} retry={retry} />
      )}
    </>
  )
}

function Settings({
  group,
  me,
  role,
  retry,
}: {
  group: GroupDoc
  me: GroupMemberDoc
  role: string
  retry: () => void
}) {
  const { note, bans, requests } = useGroupSettings(group.id)
  const members = useGroupMembers(group.id)
  if (note.error) return <Retry retry={retry} />
  if (note.loading) return <Loading />
  return (
    <div className="flex flex-col gap-5 px-4">
      <GroupInfoForm group={group} role={role} note={note.data?.text ?? ''}>
        {members.error || requests.error || bans.error ? (
          <Retry retry={retry} />
        ) : members.loading || requests.loading || bans.loading ? (
          <Loading />
        ) : (
          <MemberManagement
            group={group}
            me={me}
            members={members.members}
            requests={requests.data}
            bans={bans.data}
          />
        )}
      </GroupInfoForm>
    </div>
  )
}
