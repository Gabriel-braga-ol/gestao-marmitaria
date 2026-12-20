import { describe, expect, it } from 'vitest'
import {
  FORMULARIO_PRODUTO_VAZIO,
  lerPreco,
  montarCorpoAtualizacaoProduto,
  montarCorpoNovoProduto,
  preencherFormulario,
} from './formularioProduto'

describe('lerPreco', () => {
  it('aceita vírgula decimal, milhar com ponto e ponto decimal', () => {
    expect(lerPreco('12,50')).toBe(12.5)
    expect(lerPreco('1.234,56')).toBe(1234.56)
    expect(lerPreco('12.50')).toBe(12.5)
    expect(lerPreco(' R$ 18,90 ')).toBe(18.9)
  })

  it('manda 0 para a API recusar o que não é número', () => {
    expect(lerPreco('')).toBe(0)
    expect(lerPreco('doze')).toBe(0)
  })
})

describe('preencherFormulario', () => {
  it('mostra o preço com vírgula e o tipo como texto do select', () => {
    const formulario = preencherFormulario({
      id: 1,
      nome: 'Marmita fit',
      descricao: null,
      preco: 22.5,
      tipo: 1,
      ativo: false,
    })

    expect(formulario).toEqual({ nome: 'Marmita fit', descricao: '', preco: '22,50', tipo: '1', ativo: false })
  })
})

describe('montarCorpoNovoProduto', () => {
  it('manda descrição em branco como nula e tipo não escolhido como 0, sem o campo ativo', () => {
    const corpo = montarCorpoNovoProduto({ ...FORMULARIO_PRODUTO_VAZIO, nome: 'Suco', descricao: '  ', preco: '7' })

    expect(corpo).toEqual({ nome: 'Suco', descricao: null, preco: 7, tipo: 0 })
  })
})

describe('montarCorpoAtualizacaoProduto', () => {
  it('inclui o campo ativo', () => {
    const corpo = montarCorpoAtualizacaoProduto({ ...FORMULARIO_PRODUTO_VAZIO, tipo: '2', ativo: false })

    expect(corpo.tipo).toBe(2)
    expect(corpo.ativo).toBe(false)
  })
})
