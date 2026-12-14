import type { QueryDocumentSnapshot, SnapshotOptions } from 'firebase/firestore'
import { describe, expect, it } from 'vitest'
import { converter, stripUndefined } from './converter'

/** QueryDocumentSnapshot palsu: converter hanya memakai id dan data(options). */
function snapshot(id: string, data: Record<string, unknown>) {
  const seen: (SnapshotOptions | undefined)[] = []
  const snap = {
    id,
    data: (options?: SnapshotOptions) => {
      seen.push(options)
      return data
    },
  } as unknown as QueryDocumentSnapshot
  return { snap, seen }
}

describe('stripUndefined', () => {
  it('membuang field undefined, menyimpan null dan nilai falsy lain', () => {
    expect(stripUndefined({ a: 1, b: undefined, c: null, d: 0, e: '', f: false })).toEqual({
      a: 1,
      c: null,
      d: 0,
      e: '',
      f: false,
    })
  })

  it('bekerja rekursif ke objek bersarang', () => {
    expect(stripUndefined({ a: { b: undefined, c: { d: undefined, e: 2 } } })).toEqual({
      a: { c: { e: 2 } },
    })
  })

  it('membuang undefined di dalam array tanpa menyisakan lubang', () => {
    expect(stripUndefined({ tags: ['a', undefined, 'b'] })).toEqual({ tags: ['a', 'b'] })
  })

  it('menelusuri objek di dalam array', () => {
    expect(stripUndefined({ list: [{ a: 1, b: undefined }] })).toEqual({ list: [{ a: 1 }] })
  })

  it('tidak mengubah objek asal', () => {
    const input = { a: 1, b: undefined, nested: { c: undefined, d: 2 } }
    stripUndefined(input)
    expect('b' in input).toBe(true)
    expect('c' in input.nested).toBe(true)
  })

  it('membiarkan objek non-polos apa adanya (Timestamp, FieldValue, DocumentReference)', () => {
    class FakeTimestamp {
      seconds: number
      constructor(seconds: number) {
        this.seconds = seconds
      }
      toDate() {
        return new Date(this.seconds * 1000)
      }
    }
    const ts = new FakeTimestamp(1_766_000_000)
    const out = stripUndefined({ createdAt: ts })
    // Identitas dipertahankan: tidak disalin jadi objek polos.
    expect(out.createdAt).toBe(ts)
    expect(out.createdAt).toBeInstanceOf(FakeTimestamp)
  })

  it('nilai primitif dan null dikembalikan apa adanya', () => {
    expect(stripUndefined(5)).toBe(5)
    expect(stripUndefined('x')).toBe('x')
    expect(stripUndefined(null)).toBe(null)
    expect(stripUndefined(undefined)).toBe(undefined)
  })

  it('Date dibiarkan apa adanya', () => {
    const d = new Date('2026-12-17T12:00:00Z')
    expect(stripUndefined({ at: d }).at).toBe(d)
  })
})

describe('converter().toFirestore', () => {
  type Row = { id: string; name: string; note?: string }
  const conv = converter<Row>()

  it('membuang field id', () => {
    const out = conv.toFirestore({ id: 'abc', name: 'Rina' })
    expect(out).toEqual({ name: 'Rina' })
    expect('id' in out).toBe(false)
  })

  it('membuang field undefined', () => {
    expect(conv.toFirestore({ id: 'abc', name: 'Rina', note: undefined })).toEqual({ name: 'Rina' })
  })

  it('dokumen tanpa id tetap aman', () => {
    expect(conv.toFirestore({ name: 'Rina' } as unknown as Row)).toEqual({ name: 'Rina' })
  })
})

describe('converter().fromFirestore', () => {
  type Row = { id: string; name: string }
  const conv = converter<Row>()

  it('menyisipkan id dokumen', () => {
    const { snap } = snapshot('grup-1', { name: 'Kalkulus' })
    expect(conv.fromFirestore(snap)).toEqual({ id: 'grup-1', name: 'Kalkulus' })
  })

  it('id dokumen menang atas field id di dalam data', () => {
    const { snap } = snapshot('grup-1', { name: 'Kalkulus', id: 'id-lama' })
    expect(conv.fromFirestore(snap).id).toBe('grup-1')
  })

  it('meneruskan SnapshotOptions ke data()', () => {
    const { snap, seen } = snapshot('grup-1', { name: 'Kalkulus' })
    const options: SnapshotOptions = { serverTimestamps: 'estimate' }
    conv.fromFirestore(snap, options)
    expect(seen).toEqual([options])
  })

  it('baca lalu tulis kembali menghasilkan data semula', () => {
    const { snap } = snapshot('grup-1', { name: 'Kalkulus' })
    expect(conv.toFirestore(conv.fromFirestore(snap))).toEqual({ name: 'Kalkulus' })
  })
})
