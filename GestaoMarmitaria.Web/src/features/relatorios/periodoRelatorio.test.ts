import { describe, expect, it } from 'vitest'
import { lerPeriodo, periodoPadrao } from './periodoRelatorio'

describe('periodoPadrao', () => {
  it('vai do primeiro dia do mês até hoje', () => {
    expect(periodoPadrao('2026-12-20')).toEqual({ dataInicial: '2026-12-01', dataFinal: '2026-12-20' })
  })
})

describe('lerPeriodo', () => {
  it('usa o padrão quando a URL não tem período', () => {
    expect(lerPeriodo(new URLSearchParams(''), '2026-12-20')).toEqual(periodoPadrao('2026-12-20'))
  })

  it('repassa o período da URL como está, inclusive data vazia ou invertida', () => {
    const periodo = lerPeriodo(new URLSearchParams('dataInicial=2026-12-10&dataFinal='), '2026-12-20')

    expect(periodo).toEqual({ dataInicial: '2026-12-10', dataFinal: '' })
    expect(lerPeriodo(new URLSearchParams('dataInicial=2026-12-10&dataFinal=2026-12-01'), '2026-12-20')).toEqual({
      dataInicial: '2026-12-10',
      dataFinal: '2026-12-01',
    })
  })
})
