import { groupsService, isMockGroupData } from '../groups/service'
import { createFirestoreModerationService } from './firestoreService'
import { createMockModerationService } from './mockService'
import { getMockModerationStore } from './mockStore'
import type { ModerationService } from './types'

/**
 * Satu-satunya instance service moderasi. Mode dummy mengikuti data grup
 * (`VITE_USE_MOCK_DATA=true`), supaya sanksi dan hapus pesan langsung terlihat di chat dummy.
 */
export const moderationService: ModerationService = isMockGroupData
  ? createMockModerationService({ store: getMockModerationStore(), groups: groupsService })
  : createFirestoreModerationService(groupsService)
