/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY: string
  readonly VITE_FIREBASE_AUTH_DOMAIN: string
  readonly VITE_FIREBASE_PROJECT_ID: string
  readonly VITE_FIREBASE_STORAGE_BUCKET: string
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID: string
  readonly VITE_FIREBASE_APP_ID: string
  readonly VITE_FIREBASE_MEASUREMENT_ID?: string
  /** 'true' = mode dummy auth (hanya saat dev). Lihat src/features/auth/mockUsers.ts. */
  readonly VITE_USE_MOCK_AUTH?: string
  readonly VITE_USE_MOCK_DATA?: string
  /** User contoh untuk mode dummy: 'adult' (default) atau 'student'. */
  readonly VITE_MOCK_USER?: string
  /** Status mode dummy: 'ready' (default), 'needsOnboarding', 'unverified', atau 'signedOut'. */
  readonly VITE_MOCK_STATUS?: string
  /** 'true' = data grup & chat dari penyimpanan in-memory (hanya saat dev). Lihat src/features/groups/mockData.ts. */
  readonly VITE_USE_MOCK_DATA?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
