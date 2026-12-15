import { auth } from '../../lib/firebase'
import { getMockUser, isMockAuth, mockStatus } from '../auth/mockUsers'
import { firestoreRepository } from './firestoreRepository'
import { mockRepository } from './mockRepository'
import type { SessionRepository } from './sessionRepository'

const stores = new Map<string, SessionRepository>()
export function repository(): SessionRepository {
  if (!import.meta.env.DEV || import.meta.env.VITE_USE_MOCK_DATA !== 'true')
    return firestoreRepository
  const account = isMockAuth || !auth.currentUser ? getMockUser().profile : auth.currentUser
  let store = stores.get(account.uid)
  if (!store) {
    store = mockRepository({
      uid: account.uid,
      displayName: account.displayName ?? 'Peserta',
      accountMode: 'accountMode' in account ? account.accountMode : 'adult',
      emailVerified: account.emailVerified && (!isMockAuth || mockStatus() === 'ready'),
    })
    stores.set(account.uid, store)
  }
  return store
}
