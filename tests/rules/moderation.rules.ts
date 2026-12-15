import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

// Security rules moderasi (Batch 2). Jalankan: npm run test:rules
// Semua data di sini sintetis dan hanya ada di emulator.

let env: RulesTestEnvironment

function todayWib() {
  return new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10)
}

function as(uid: string, verified = true): Firestore {
  return env
    .authenticatedContext(uid, { email: `${uid}@example.com`, email_verified: verified })
    .firestore() as unknown as Firestore
}

async function seed(extra?: (db: Firestore) => Promise<void>) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore() as unknown as Firestore
    const users = { rizky: 'adult', nabila: 'student', dimas: 'adult', mod: 'adult' }
    for (const [uid, mode] of Object.entries(users)) {
      await setDoc(doc(db, 'users', uid), { uid, displayName: uid, accountMode: mode })
    }
    await setDoc(doc(db, 'moderators/mod'), { uid: 'mod', createdAt: Timestamp.now() })
    await setDoc(doc(db, 'reports/r1'), {
      reporterId: 'rizky',
      reporterMode: 'adult',
      target: { kind: 'user', uid: 'dimas' },
      reportedUid: 'dimas',
      reportedMode: 'adult',
      category: 'spam',
      evidence: {},
      priority: 'normal',
      status: 'open',
      createdAt: Timestamp.now(),
    })
    await extra?.(db)
  })
}

function report(reporter: string, mode: string, patch: Record<string, unknown> = {}) {
  return {
    reporterId: reporter,
    reporterMode: mode,
    target: { kind: 'user', uid: 'dimas' },
    reportedUid: 'dimas',
    reportedMode: 'adult',
    category: 'spam',
    evidence: { targetName: 'dimas' },
    priority: mode === 'student' ? 'high' : 'normal',
    status: 'open',
    createdAt: serverTimestamp(),
    ...patch,
  }
}

/** Laporan dan kuota dalam satu batch, seperti submitReport. */
function submit(db: Firestore, uid: string, id: string, data: object, count: number) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'reports', id), data)
  batch.set(doc(db, 'reportQuotas', uid), { day: todayWib(), count })
  return batch.commit()
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-gloomeet',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})

beforeEach(async () => {
  await env.clearFirestore()
})

afterAll(async () => {
  await env?.cleanup()
})

describe('reports', () => {
  it('user biasa membaca reports gagal, moderator lulus', async () => {
    await seed()
    await assertFails(getDoc(doc(as('rizky'), 'reports/r1')))
    await assertFails(getDocs(collection(as('rizky'), 'reports')))
    await assertSucceeds(
      getDocs(query(collection(as('mod'), 'reports'), where('status', 'in', ['open']))),
    )
  })

  it('laporan dari akun pelajar wajib prioritas tinggi', async () => {
    await seed()
    const db = as('nabila')
    await assertFails(submit(db, 'nabila', 'r2', report('nabila', 'student', { priority: 'normal' }), 1))
    await assertSucceeds(submit(db, 'nabila', 'r3', report('nabila', 'student'), 1))
  })

  it('mengaku mode lain atau melapor atas nama orang lain gagal', async () => {
    await seed()
    const db = as('rizky')
    await assertFails(submit(db, 'rizky', 'r2', report('rizky', 'student'), 1))
    await assertFails(submit(db, 'rizky', 'r3', report('nabila', 'student'), 1))
  })

  it('laporan ke-11 hari ini gagal', async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'reportQuotas/rizky'), { day: todayWib(), count: 10 })
    })
    await assertFails(submit(as('rizky'), 'rizky', 'r2', report('rizky', 'adult'), 11))
  })

  it('moderator menandai ditinjau lulus; mengubah kategori gagal', async () => {
    await seed()
    const db = as('mod')
    await assertSucceeds(
      setDoc(
        doc(db, 'reports/r1'),
        { status: 'in_review', reviewerId: 'mod', updatedAt: serverTimestamp() },
        { merge: true },
      ),
    )
    await assertFails(setDoc(doc(db, 'reports/r1'), { category: 'scam' }, { merge: true }))
  })
})

describe('blocks', () => {
  it('pemblok membuat dan membaca blok sendiri; blok atas nama orang lain gagal', async () => {
    await seed()
    const db = as('rizky')
    await assertSucceeds(
      setDoc(doc(db, 'blocks/rizky_dimas'), {
        blockerUid: 'rizky',
        blockedUid: 'dimas',
        createdAt: serverTimestamp(),
      }),
    )
    await assertSucceeds(getDocs(query(collection(db, 'blocks'), where('blockerUid', '==', 'rizky'))))
    await assertFails(getDoc(doc(as('dimas'), 'blocks/rizky_dimas')))
    await assertFails(
      setDoc(doc(as('dimas'), 'blocks/rizky_nabila'), {
        blockerUid: 'rizky',
        blockedUid: 'nabila',
        createdAt: serverTimestamp(),
      }),
    )
  })
})

describe('sanctions dan moderators', () => {
  it('sanksi dibaca pemilik dan moderator, ditulis hanya moderator', async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'sanctions/dimas'), {
        uid: 'dimas',
        level: 'warning',
        history: [],
        updatedAt: Timestamp.now(),
      })
    })
    await assertSucceeds(getDoc(doc(as('dimas'), 'sanctions/dimas')))
    await assertFails(getDoc(doc(as('rizky'), 'sanctions/dimas')))
    await assertSucceeds(getDoc(doc(as('mod'), 'sanctions/dimas')))
    const entry = { level: 'mute_24h', reason: 'x', moderatorId: 'rizky', createdAt: Timestamp.now() }
    await assertFails(
      setDoc(doc(as('rizky'), 'sanctions/dimas'), {
        uid: 'dimas',
        level: 'mute_24h',
        history: [entry],
        updatedAt: Timestamp.now(),
      }),
    )
    await assertSucceeds(
      setDoc(doc(as('mod'), 'sanctions/dimas'), {
        uid: 'dimas',
        level: 'mute_24h',
        until: Timestamp.fromMillis(Date.now() + 86_400_000),
        history: [{ ...entry, moderatorId: 'mod' }],
        updatedAt: Timestamp.now(),
      }),
    )
  })

  it('moderators hanya terbaca pemiliknya dan tidak bisa ditulis', async () => {
    await seed()
    await assertSucceeds(getDoc(doc(as('mod'), 'moderators/mod')))
    await assertSucceeds(getDoc(doc(as('rizky'), 'moderators/rizky')))
    await assertFails(getDoc(doc(as('rizky'), 'moderators/mod')))
    await assertFails(setDoc(doc(as('rizky'), 'moderators/rizky'), { uid: 'rizky' }))
  })
})
