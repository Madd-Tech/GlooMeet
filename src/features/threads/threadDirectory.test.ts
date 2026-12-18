import { expect, it } from 'vitest'
import { createThreadData } from './mockData'
import { directoryOriginIds, directoryPath, filterThreads } from './threadDirectory'
import { visibleThreads } from './threadLinks'
import { MOCK_ADULT_UID } from '../groups/mockData'

const rows = visibleThreads(
  createThreadData(Date.now())
    .entries.map((e) => e.thread)
    .filter((t) => t.groupId === 'g-react-dasar'),
  [],
  new Set(),
)
it('menjaga jalur daftar dan urutan aktivitas saat tidak ada pencarian', () => {
  expect(directoryPath('grup #1')).toBe('/grup/grup%20%231/utas')
  expect(filterThreads(rows, MOCK_ADULT_UID, '   ', 'all', false)).toEqual(rows)
  expect(rows.map((t) => t.id)).toEqual(['react-answer', 'react-state', 'react-key'])
})
it('mencari kata judul tanpa membedakan urutan, kapital, dan spasi', () => {
  expect(filterThreads(rows, MOCK_ADULT_UID, ' REACT   efek ', 'active', false)).toEqual([rows[0]])
  expect(filterThreads(rows, MOCK_ADULT_UID, 'unsubscribe', 'all', false)).toEqual([])
})
it('menggabungkan status dan keikutsertaan pengguna, termasuk utas selesai', () => {
  expect(filterThreads(rows, MOCK_ADULT_UID, '', 'resolved', false)).toEqual([rows[2]])
  expect(filterThreads(rows, MOCK_ADULT_UID, '', 'active', true)).toEqual([rows[0]])
  expect(filterThreads(rows, MOCK_ADULT_UID, '', 'resolved', true)).toEqual([])
  expect(filterThreads(rows, rows[2].createdBy, 'key', 'resolved', true)).toEqual([rows[2]])
})

it('menggabungkan pertanyaan dan induk unik meski urutan aktivitas berubah', () => {
  const expected = ['react-answer', 'react-key', 'react-question', 'react-state']
  expect(directoryOriginIds([...rows, rows[0]])).toEqual(expected)
  expect(directoryOriginIds([...rows].reverse())).toEqual(expected)
})
