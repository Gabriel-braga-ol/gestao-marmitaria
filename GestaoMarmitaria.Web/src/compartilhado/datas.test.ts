import { describe, expect, it } from 'vitest'
import { hojeEmBrasilia } from './datas'

describe('hojeEmBrasilia', () => {
  it('usa o dia de Brasília, e não o de UTC', () => {
    // 02:30 UTC de 15/12 ainda é 23:30 de 14/12 em Brasília.
    expect(hojeEmBrasilia(new Date('2026-12-15T02:30:00Z'))).toBe('2026-12-14')
    expect(hojeEmBrasilia(new Date('2026-12-15T03:00:00Z'))).toBe('2026-12-15')
  })
})
