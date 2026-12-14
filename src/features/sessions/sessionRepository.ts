import type { Attendance, Session, SessionMessage, SessionParent } from '../../types'
import type { Viewer, ParentContext, Change, QueryOptions } from './sessionTypes'

export type Listener<T> = { next: (value: T) => void; error: (error: Error) => void }
export type Subscription<T> = (listener: Listener<T>) => () => void
export interface SessionRepository {
  viewer: () => Viewer | Promise<Viewer>
  context: (parent: SessionParent) => Promise<ParentContext>

  newId: () => string
  create: (s: Session, message?: SessionMessage) => Promise<void>
  change: (
    id: string,
    uid: string | undefined,
    apply: (
      s: Session,
      existing: Attendance | undefined,
      capacity: number,
      name?: string,
    ) => Change,
  ) => Promise<void>
  confirm: (
    id: string,
    uid: string,
    apply: (
      s: Session,
      records: Attendance[],
    ) => Pick<Attendance, 'confirmedUids' | 'confirmedAt' | 'topicFeedback'>,
  ) => Promise<void>
  list: (options: QueryOptions) => Promise<Session[]>
  watch: (id: string) => Subscription<Session | null>
  watchAttendance: (id: string) => Subscription<Attendance[]>
  watchMine: (id: string, uid: string) => Subscription<Attendance | null>
  watchList: (options: QueryOptions) => Subscription<Session[]>
}
