import { describe, expect, it } from 'vitest'
import {
  initialForm,
  toNewGroup,
  validateCreateGroup,
  type CreateGroupForm,
} from './createGroupForm'

const valid: CreateGroupForm = {
  ...initialForm('university'),
  name: 'Fisika Dasar',
  topic: 'Fisika',
}

describe('initialForm', () => {
  it('jenjang mengikuti profil, kapasitas 30, publik', () => {
    expect(initialForm('sma_smk')).toMatchObject({
      targetLevel: 'sma_smk',
      capacity: '30',
      visibility: 'public',
      studentOnly: false,
    })
    expect(initialForm(null).targetLevel).toBe('university')
  })
})

describe('validateCreateGroup', () => {
  it('isian lengkap tidak punya error', () => {
    expect(validateCreateGroup(valid)).toEqual({})
  })

  it('nama 3–40 karakter setelah spasi dibuang', () => {
    expect(validateCreateGroup({ ...valid, name: '  ab ' }).name).toBe('Nama grup minimal 3 huruf.')
    expect(validateCreateGroup({ ...valid, name: 'a'.repeat(41) }).name).toBe(
      'Nama grup maksimal 40 karakter.',
    )
    expect(validateCreateGroup({ ...valid, name: 'a'.repeat(40) }).name).toBeUndefined()
  })

  it('topik wajib', () => {
    expect(validateCreateGroup({ ...valid, topic: null }).topic).toBe('Pilih satu topik.')
  })

  it('deskripsi opsional, maks. 300', () => {
    expect(validateCreateGroup({ ...valid, description: '' }).description).toBeUndefined()
    expect(validateCreateGroup({ ...valid, description: 'x'.repeat(301) }).description).toBe(
      'Deskripsi maksimal 300 karakter.',
    )
  })

  it('kapasitas bilangan bulat 2–100', () => {
    for (const capacity of ['', '1', '101', '2.5', 'abc', '-3']) {
      expect(validateCreateGroup({ ...valid, capacity }).capacity, capacity).toBeDefined()
    }
    for (const capacity of ['2', '100', ' 30 ']) {
      expect(validateCreateGroup({ ...valid, capacity }).capacity, capacity).toBeUndefined()
    }
  })
})

describe('toNewGroup', () => {
  it('merapikan teks dan mengubah kapasitas jadi angka', () => {
    expect(
      toNewGroup(
        { ...valid, name: ' Fisika Dasar ', description: ' Bab 1 ', capacity: '12' },
        false,
      ),
    ).toEqual({
      name: 'Fisika Dasar',
      topic: 'Fisika',
      targetLevel: 'university',
      description: 'Bab 1',
      visibility: 'public',
      capacity: 12,
      studentOnly: false,
    })
  })

  it('khusus pelajar hanya terbawa untuk akun pelajar', () => {
    expect(toNewGroup({ ...valid, studentOnly: true }, false).studentOnly).toBe(false)
    expect(toNewGroup({ ...valid, studentOnly: true }, true).studentOnly).toBe(true)
  })
})
