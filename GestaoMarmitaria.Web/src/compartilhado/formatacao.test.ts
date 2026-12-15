import { describe, expect, it } from 'vitest'
import { formatarDataHora, formatarMoeda } from './formatacao'

describe('formatarMoeda', () => {
  it('formata em reais', () => {
    // O Intl separa "R$" do número com espaço não separável.
    expect(formatarMoeda(1234.5).replace(/\s/g, ' ')).toBe('R$ 1.234,50')
  })
})

describe('formatarDataHora', () => {
  it('converte a data UTC para o horário de Brasília', () => {
    expect(formatarDataHora('2026-12-15T02:30:00Z')).toBe('14/12/2026, 23:30')
  })

  it('devolve o texto original quando a data é ilegível', () => {
    expect(formatarDataHora('ontem')).toBe('ontem')
  })
})
