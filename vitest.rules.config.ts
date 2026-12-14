import { defineConfig } from 'vitest/config'

// Test security rules Firestore. Dijalankan lewat `npm run test:rules`, yang menyalakan
// Firestore Emulator (butuh Java) dengan project demo, tanpa menyentuh project asli.
export default defineConfig({
  test: {
    include: ['tests/rules/**/*.rules.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
})
