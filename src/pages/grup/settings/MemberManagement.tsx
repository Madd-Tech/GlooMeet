import { useState } from 'react'
import { Ellipsis, Flag } from 'lucide-react'
import { Avatar, IconButton, Input } from '../../../components/ui'
import {
  type GroupDoc,
  type GroupMemberDoc,
  type GroupJoinRequestDoc,
  memberOptions,
} from '../../../features/groups'
import { ReportSheet, reportForMember, type ReportSubject } from '../../../features/moderation'
import { formatTanggal } from '../../../lib/date'
import type { GroupBan } from '../../../types'
import { MemberActionSheet, type Selection } from './MemberActionSheet'
import { SettingsSection } from './SettingsSection'
import { JoinRequestsSection } from './JoinRequestsSection'
import { BannedMembersSection } from './BannedMembersSection'

interface Props {
  group: GroupDoc
  me: GroupMemberDoc
  members: GroupMemberDoc[]
  requests: GroupJoinRequestDoc[]
  bans: GroupBan[]
}

const labels = { owner: 'Pemilik', admin: 'Admin', member: 'Anggota' }
export function MemberManagement({ group, me, members, requests, bans }: Props) {
  const [query, setQuery] = useState('')
  const [selection, select] = useState<Selection | null>(null)
  const [notice, setNotice] = useState('')
  const [report, setReport] = useState<ReportSubject | null>(null)
  const full = group.memberCount >= group.capacity
  // Jika peran target berubah saat sheet terbuka, jangan tawarkan aksi lama.
  const current =
    selection?.kind === 'manage' ? members.find((m) => m.uid === selection.person.uid) : null
  const validSelection =
    selection?.kind !== 'manage' ||
    (current &&
      current.role === selection.person.role &&
      memberOptions(me.role, current.role).length > 0)
  const list = members.filter((m) =>
    m.displayName.toLowerCase().includes(query.trim().toLowerCase()),
  )
  function close(message?: string) {
    select(null)
    setNotice(message ?? '')
  }
  return (
    <>
      <SettingsSection title="Anggota dan admin">
        {(group.visibility === 'private' || requests.length > 0) && (
          <JoinRequestsSection full={full} requests={requests} select={select} />
        )}
        {notice && (
          <p role="status" className="m-0 rounded-field bg-hl-soft p-3 text-small wrap-anywhere">
            {notice}
          </p>
        )}
        <Input
          label="Cari anggota"
          placeholder="Nama anggota"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {list.map((person) => (
            <li key={person.uid} className="flex items-center gap-3">
              <Avatar name={person.displayName} src={person.photoURL} />
              <div className="min-w-0 flex-1 wrap-anywhere">
                <strong className="text-small">
                  {person.displayName}
                  {person.uid === me.uid ? ' (kamu)' : ''}
                </strong>
                <p className="m-0 text-caption text-muted">
                  {labels[person.role]} · Bergabung{' '}
                  {formatTanggal(person.joinedAt, { tahun: true })}
                </p>
              </div>
              {person.uid !== me.uid && (
                <IconButton
                  label={'Laporkan ' + person.displayName}
                  icon={<Flag aria-hidden />}
                  onClick={() => setReport(reportForMember(group.id, person))}
                />
              )}
              {person.uid !== me.uid && memberOptions(me.role, person.role).length > 0 && (
                <IconButton
                  label={'Kelola ' + person.displayName}
                  icon={<Ellipsis aria-hidden />}
                  onClick={() => select({ kind: 'manage', person })}
                />
              )}
            </li>
          ))}
        </ul>
        <p role="status" className="m-0 text-caption text-muted">
          {list.length
            ? 'Menampilkan ' + list.length + ' dari ' + members.length + ' anggota'
            : 'Anggota tidak ditemukan.'}
        </p>
      </SettingsSection>
      <BannedMembersSection bans={bans} select={select} />
      {selection && validSelection && (
        <MemberActionSheet
          key={me.role}
          id={group.id}
          role={me.role}
          selection={selection}
          full={full}
          close={close}
        />
      )}
      <ReportSheet subject={report} onClose={() => setReport(null)} />
    </>
  )
}
