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
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

// Security rules grup (Batch 2). Jalankan: npm run test:rules
// Semua data di sini sintetis dan hanya ada di emulator.

let env: RulesTestEnvironment

type Mode = 'adult' | 'student'

/** Profil minimal: rules grup hanya membaca accountMode dan displayName. */
const USERS: Record<string, { mode: Mode; name: string }> = {
  owner: { mode: 'adult', name: 'Pemilik' },
  admin: { mode: 'adult', name: 'Admin' },
  member: { mode: 'adult', name: 'Anggota' },
  budi: { mode: 'adult', name: 'Budi' },
  rizky: { mode: 'adult', name: 'Rizky' },
  nabila: { mode: 'student', name: 'Nabila' },
  pelajar: { mode: 'student', name: 'Pemilik Pelajar' },
}

/** 'YYYY-MM-DD' hari ini menurut WIB, sama dengan rules. */
function todayWib() {
  return new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10)
}

function as(uid: string, verified = true): Firestore {
  return env
    .authenticatedContext(uid, { email: `${uid}@example.com`, email_verified: verified })
    .firestore() as unknown as Firestore
}

function group(patch: Record<string, unknown>) {
  const now = Timestamp.now()
  return {
    name: 'Grup Contoh',
    topic: 'Basis Data',
    targetLevel: 'university',
    description: '',
    visibility: 'public',
    studentOnly: false,
    capacity: 5,
    ownerId: 'owner',
    memberCount: 3,
    lastActivityAt: now,
    createdAt: now,
    ...patch,
  }
}

function member(uid: string, role: 'owner' | 'admin' | 'member') {
  return {
    uid,
    role,
    displayName: USERS[uid].name,
    accountMode: USERS[uid].mode,
    joinedAt: Timestamp.now(),
  }
}

function newMember(uid: string, role: 'owner' | 'member' = 'member') {
  return {
    uid,
    role,
    displayName: USERS[uid].name,
    accountMode: USERS[uid].mode,
    joinedAt: serverTimestamp(),
  }
}

/** Data awal (ditulis tanpa rules). */
async function seed(extra?: (db: Firestore) => Promise<void>) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore() as unknown as Firestore
    for (const [uid, u] of Object.entries(USERS)) {
      await setDoc(doc(db, 'users', uid), { uid, displayName: u.name, accountMode: u.mode })
    }
    const groups: Record<string, [Record<string, unknown>, [string, 'owner' | 'admin' | 'member'][]]> = {
      'g-pub': [{}, [['owner', 'owner'], ['admin', 'admin'], ['member', 'member']]],
      'g-full': [{ capacity: 3 }, [['owner', 'owner'], ['admin', 'admin'], ['member', 'member']]],
      'g-priv': [{ visibility: 'private' }, [['owner', 'owner'], ['admin', 'admin'], ['member', 'member']]],
      'g-pelajar': [
        { studentOnly: true, ownerId: 'pelajar', memberCount: 1, targetLevel: 'sma_smk' },
        [['pelajar', 'owner']],
      ],
    }
    for (const [id, [patch, members]] of Object.entries(groups)) {
      await setDoc(doc(db, 'groups', id), group(patch))
      for (const [uid, role] of members) await setDoc(doc(db, 'groups', id, 'members', uid), member(uid, role))
      await setDoc(doc(db, 'groups', id, 'messages', 'm1'), {
        type: 'text',
        senderId: 'owner',
        text: 'Halo semua',
        audience: 'all',
        createdAt: Timestamp.now(),
      })
    }
    await extra?.(db)
  })
}

/** Gabung grup publik seperti joinPublicGroup: anggota, memberCount + 1, penanda. */
function joinBatch(db: Firestore, groupId: string, uid: string, count: number) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'groups', groupId, 'members', uid), newMember(uid))
  batch.update(doc(db, 'groups', groupId), { memberCount: count })
  batch.set(doc(db, 'groups', groupId, 'meta', 'memberChange'), { uid, at: serverTimestamp() })
  return batch.commit()
}

/** Buat grup seperti createGroup: grup, anggota pemilik, kuota harian. */
function createBatch(db: Firestore, uid: string, id: string, quotaCount: number) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'groups', id), {
    ...group({ ownerId: uid, memberCount: 1 }),
    lastActivityAt: serverTimestamp(),
    createdAt: serverTimestamp(),
  })
  batch.set(doc(db, 'groups', id, 'members', uid), newMember(uid, 'owner'))
  batch.set(doc(db, 'groupCreateQuotas', uid), { day: todayWib(), count: quotaCount })
  return batch.commit()
}

function textMessage(uid: string, text = 'Ada yang sudah coba soal nomor 3?') {
  return {
    type: 'text',
    senderId: uid,
    senderDisplayName: USERS[uid].name,
    text,
    audience: 'all',
    createdAt: serverTimestamp(),
  }
}

const chat = (db: Firestore, groupId: string, mode: Mode) =>
  getDocs(
    query(
      collection(db, 'groups', groupId, 'messages'),
      where('audience', 'in', ['all', mode]),
      orderBy('createdAt'),
    ),
  )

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

describe('groups: bergabung', () => {
  it('join grup publik lulus', async () => {
    await seed()
    await assertSucceeds(joinBatch(as('rizky'), 'g-pub', 'rizky', 4))
  })

  it('join grup penuh gagal', async () => {
    await seed()
    await assertFails(joinBatch(as('rizky'), 'g-full', 'rizky', 4))
  })

  it('dewasa join grup khusus pelajar gagal, pelajar lulus', async () => {
    await seed()
    await assertFails(joinBatch(as('rizky'), 'g-pelajar', 'rizky', 2))
    await assertSucceeds(joinBatch(as('nabila'), 'g-pelajar', 'nabila', 2))
  })

  it('join grup privat langsung (tanpa permintaan) gagal', async () => {
    await seed()
    await assertFails(joinBatch(as('rizky'), 'g-priv', 'rizky', 4))
  })

  it('memberCount dinaikkan tanpa dokumen anggota gagal', async () => {
    await seed()
    const db = as('member')
    await assertFails(updateDoc(doc(db, 'groups/g-pub'), { memberCount: 4 }))
    const batch = writeBatch(db)
    batch.update(doc(db, 'groups/g-pub'), { memberCount: 4 })
    batch.set(doc(db, 'groups/g-pub/meta/memberChange'), { uid: 'member', at: serverTimestamp() })
    await assertFails(batch.commit())
  })

  it('admin menerima permintaan grup privat lulus', async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'groups/g-priv/joinRequests/rizky'), {
        uid: 'rizky',
        displayName: 'Rizky',
        accountMode: 'adult',
        status: 'pending',
        createdAt: Timestamp.now(),
      })
    })
    const db = as('admin')
    const batch = writeBatch(db)
    batch.set(doc(db, 'groups/g-priv/members/rizky'), newMember('rizky'))
    batch.update(doc(db, 'groups/g-priv'), { memberCount: 4 })
    batch.set(doc(db, 'groups/g-priv/meta/memberChange'), { uid: 'rizky', at: serverTimestamp() })
    batch.update(doc(db, 'groups/g-priv/joinRequests/rizky'), {
      status: 'approved',
      decidedBy: 'admin',
      decidedAt: serverTimestamp(),
    })
    await assertSucceeds(batch.commit())
  })
})

describe('groups: baca', () => {
  it('dewasa membaca grup khusus pelajar gagal, pelajar lulus', async () => {
    await seed()
    await assertFails(getDoc(doc(as('rizky'), 'groups/g-pelajar')))
    await assertSucceeds(getDoc(doc(as('nabila'), 'groups/g-pelajar')))
  })

  it('mode terbatas hanya melihat grup publik non-khusus-pelajar', async () => {
    await seed()
    const db = as('budi', false)
    await assertSucceeds(getDoc(doc(db, 'groups/g-pub')))
    await assertFails(getDoc(doc(db, 'groups/g-priv')))
    await assertSucceeds(
      getDocs(
        query(
          collection(db, 'groups'),
          where('visibility', '==', 'public'),
          where('studentOnly', '==', false),
          orderBy('lastActivityAt', 'desc'),
        ),
      ),
    )
    await assertFails(getDocs(collection(db, 'groups')))
  })

  it('query Jelajah dewasa dengan filter studentOnly lulus', async () => {
    await seed()
    const db = as('rizky')
    await assertSucceeds(
      getDocs(query(collection(db, 'groups'), where('studentOnly', '==', false), orderBy('lastActivityAt', 'desc'))),
    )
    await assertFails(getDocs(collection(db, 'groups')))
  })
})

describe('groups: chat', () => {
  it('anggota terverifikasi membaca chat lulus', async () => {
    await seed()
    await assertSucceeds(chat(as('member'), 'g-priv', 'adult'))
  })

  it('user belum verifikasi membaca chat gagal', async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'groups/g-pub/members/budi'), member('budi', 'member'))
    })
    await assertFails(chat(as('budi', false), 'g-pub', 'adult'))
  })

  it('non-anggota membaca chat grup privat gagal', async () => {
    await seed()
    await assertFails(chat(as('rizky'), 'g-priv', 'adult'))
    await assertFails(getDoc(doc(as('rizky'), 'groups/g-priv/messages/m1')))
  })

  it('anggota mengirim pesan lulus; teks kosong atau terlalu panjang gagal', async () => {
    await seed()
    const db = as('member')
    await assertSucceeds(setDoc(doc(db, 'groups/g-pub/messages/m2'), textMessage('member')))
    await assertFails(setDoc(doc(db, 'groups/g-pub/messages/m3'), textMessage('member', '')))
    await assertFails(
      setDoc(doc(db, 'groups/g-pub/messages/m4'), textMessage('member', 'a'.repeat(2001))),
    )
  })

  it('mengirim pesan saat dibisukan gagal', async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'sanctions/member'), {
        uid: 'member',
        level: 'mute_24h',
        until: Timestamp.fromMillis(Date.now() + 3_600_000),
        history: [],
        updatedAt: Timestamp.now(),
      })
    })
    await assertFails(setDoc(doc(as('member'), 'groups/g-pub/messages/m2'), textMessage('member')))
  })

  it('anggota biasa menghapus pesan gagal, admin lulus', async () => {
    await seed()
    const soft = { deletedAt: serverTimestamp(), deletedBy: '', deletedByRole: 'admin', pinned: false, text: '' }
    await assertFails(updateDoc(doc(as('member'), 'groups/g-pub/messages/m1'), { ...soft, deletedBy: 'member' }))
    await assertSucceeds(updateDoc(doc(as('admin'), 'groups/g-pub/messages/m1'), { ...soft, deletedBy: 'admin' }))
  })
})

describe('groups: pengaturan', () => {
  it('anggota mengubah kapasitas gagal', async () => {
    await seed()
    await assertFails(updateDoc(doc(as('member'), 'groups/g-pub'), { capacity: 10 }))
  })

  it('admin menurunkan kapasitas di bawah jumlah anggota gagal, sama dengan jumlah lulus', async () => {
    await seed()
    const db = as('admin')
    await assertFails(updateDoc(doc(db, 'groups/g-pub'), { capacity: 2 }))
    await assertSucceeds(updateDoc(doc(db, 'groups/g-pub'), { capacity: 3 }))
  })

  it('studentOnly tidak bisa diubah', async () => {
    await seed()
    await assertFails(updateDoc(doc(as('owner'), 'groups/g-pub'), { studentOnly: true }))
  })

  it('serah kepemilikan oleh pemilik lulus', async () => {
    await seed()
    const db = as('owner')
    const batch = writeBatch(db)
    batch.update(doc(db, 'groups/g-pub/members/owner'), { role: 'admin' })
    batch.update(doc(db, 'groups/g-pub/members/admin'), { role: 'owner' })
    batch.update(doc(db, 'groups/g-pub'), { ownerId: 'admin' })
    await assertSucceeds(batch.commit())
  })
})

describe('groups: buat grup', () => {
  it('grup ketiga hari ini lulus, grup keempat gagal', async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'groupCreateQuotas/rizky'), { day: todayWib(), count: 2 })
    })
    const db = as('rizky')
    await assertSucceeds(createBatch(db, 'rizky', 'g-baru-3', 3))
    await assertFails(createBatch(db, 'rizky', 'g-baru-4', 4))
  })

  it('membuat grup tanpa menaikkan kuota gagal', async () => {
    await seed()
    const db = as('rizky')
    const batch = writeBatch(db)
    batch.set(doc(db, 'groups/g-x'), {
      ...group({ ownerId: 'rizky', memberCount: 1 }),
      lastActivityAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    })
    batch.set(doc(db, 'groups/g-x/members/rizky'), newMember('rizky', 'owner'))
    await assertFails(batch.commit())
  })

  it('dewasa membuat grup khusus pelajar gagal', async () => {
    await seed()
    const db = as('rizky')
    const batch = writeBatch(db)
    batch.set(doc(db, 'groups/g-x'), {
      ...group({ ownerId: 'rizky', memberCount: 1, studentOnly: true }),
      lastActivityAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    })
    batch.set(doc(db, 'groups/g-x/members/rizky'), newMember('rizky', 'owner'))
    batch.set(doc(db, 'groupCreateQuotas/rizky'), { day: todayWib(), count: 1 })
    await assertFails(batch.commit())
  })

  it('belum verifikasi membuat grup gagal', async () => {
    await seed()
    await assertFails(createBatch(as('budi', false), 'budi', 'g-x', 1))
  })
})
