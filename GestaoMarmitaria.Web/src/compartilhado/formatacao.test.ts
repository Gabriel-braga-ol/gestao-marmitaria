import { describe, expect, it } from 'vitest'
import { formatarData, formatarDataHora, formatarMoeda, formatarTelefone } from './formatacao'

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

describe('formatarTelefone', () => {
  it('formata celular e fixo com DDD', () => {
    expect(formatarTelefone('21999998888')).toBe('(21) 99999-8888')
    expect(formatarTelefone('2133334444')).toBe('(21) 3333-4444')
  })

  it('devolve como veio o que não é DDD + número', () => {
    expect(formatarTelefone('999998888')).toBe('999998888')
  })
})

describe('formatarData', () => {
  it('mostra a data sem horário no formato brasileiro, sem mudar de fuso', () => {
    expect(formatarData('2026-12-20')).toBe('20/12/2026')
  })

  it('devolve como veio o que não é AAAA-MM-DD', () => {
    expect(formatarData('20/12/2026')).toBe('20/12/2026')
  })
})
