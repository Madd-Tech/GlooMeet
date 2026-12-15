import { describe, expect, it } from 'vitest'
import {
  groupInitials,
  memberCountLabel,
  pickRecommendations,
  searchGroups,
} from './exploreGroups'

const groups = [
  { id: 'a', name: 'Basis Data Kelas Malam', topic: 'Basis Data' },
  { id: 'b', name: 'Pejuang UTBK', topic: 'UTBK Saintek' },
  { id: 'c', name: 'Ngoding Bareng', topic: 'React Dasar' },
]

describe('searchGroups', () => {
  it('kosong → semua grup', () => {
    expect(searchGroups(groups, '  ')).toHaveLength(3)
  })

  it('cocok nama atau topik, tanpa membedakan huruf besar/kecil', () => {
    expect(searchGroups(groups, 'basis').map((g) => g.id)).toEqual(['a'])
    expect(searchGroups(groups, 'react').map((g) => g.id)).toEqual(['c'])
    expect(searchGroups(groups, 'UTBK').map((g) => g.id)).toEqual(['b'])
  })
})

describe('pickRecommendations', () => {
  it('membuang grup yang sudah diikuti dan membatasi jumlah', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ id: `g${i}` }))
    const picked = pickRecommendations(many, new Set(['g0', 'g2']))
    expect(picked.map((g) => g.id)).toEqual(['g1', 'g3', 'g4', 'g5', 'g6', 'g7'])
  })
})

describe('label kartu', () => {
  it('jumlah anggota dan inisial', () => {
    expect(memberCountLabel({ memberCount: 12, capacity: 30 })).toBe('12/30 anggota')
    expect(groupInitials('Basis Data Kelas Malam')).toBe('BD')
    expect(groupInitials('Statistika')).toBe('ST')
  })
})
