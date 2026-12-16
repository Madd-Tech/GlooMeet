import { useEffect, useRef, useState } from 'react'
import { Timestamp } from 'firebase/firestore'
import { useGroupActions } from '../useGroupActions'
import { canSendMessage } from '../groupRules'
import type { JoinBlockers, MessageDoc } from '../types'
import type { ChatContext } from './chatTypes'
import { compareMessages } from './messageGrouping'
import { MESSAGE_MAX } from '../serviceGuards'

type Outgoing = {
  id: string
  text: string
  createdAt: Timestamp
  failed: boolean
}

/** Simpan draf gagal hingga dicoba ulang atau dibuang. ID sama dengan dokumen Firestore. */
export function useMessageOutbox(
  { group, member }: ChatContext,
  blockers: JoinBlockers | null,
  rows: MessageDoc[],
) {
  const actions = useGroupActions()
  const [outbox, setOutbox] = useState<Outgoing[]>([])
  const [cooldown, setCooldown] = useState(false)
  const nextSend = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  function discard(id: string) {
    setOutbox((list) => list.filter((m) => m.id !== id))
  }
  function send(input: string, retryId?: string) {
    const text = input.trim()
    const now = Date.now()
    if (
      !text ||
      text.length > MESSAGE_MAX ||
      now < nextSend.current ||
      !blockers ||
      !canSendMessage(member, blockers.sanction, now)
    )
      return false
    nextSend.current = now + 1000
    setCooldown(true)
    timer.current = window.setTimeout(() => setCooldown(false), 1000)
    const id = retryId ?? crypto.randomUUID()
    setOutbox((list) => [
      ...list.filter((m) => m.id !== id),
      { id, text, createdAt: Timestamp.now(), failed: false },
    ])
    actions.sendMessage(group.id, text, { id, member, sanction: blockers.sanction }).then(
      () => discard(id),
      () => setOutbox((list) => list.map((m) => (m.id === id ? { ...m, failed: true } : m))),
    )
    return true
  }
  const byId = new Map(rows.map((m) => [m.id, m]))
  const failed = new Set<string>()
  for (const item of outbox) {
    if (item.failed) failed.add(item.id)
    if (!byId.has(item.id))
      byId.set(item.id, {
        id: item.id,
        type: 'text',
        text: item.text,
        audience: 'all',
        createdAt: item.createdAt,
        senderId: member.uid,
        pending: !item.failed,
      })
  }
  return {
    messages: [...byId.values()].sort(compareMessages),
    failed,
    send,
    discard,
    cooldown,
  }
}
