import { firestoreGroupsService } from './firestoreService'
import { createMockGroupsService } from './mockService'
import { getMockModerationStore } from '../moderation/mockStore'
import type { GroupsService } from './types'

/**
 * Mode dummy data grup: aktif hanya saat `npm run dev` dengan `VITE_USE_MOCK_DATA=true`
 * di `.env.local`. Build produksi selalu memakai Firestore.
 */
export const isMockGroupData = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK_DATA === 'true'

/** Satu-satunya instance service grup. Hook dan `useGroupActions()` memakai ini. */
export const groupsService: GroupsService = isMockGroupData
  ? createMockGroupsService({ moderation: getMockModerationStore() })
  : firestoreGroupsService
