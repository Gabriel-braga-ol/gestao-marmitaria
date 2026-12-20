import { describe, expect, it } from 'vitest'
import { TipoProduto, type Produto } from '../produtos/api'
import type { ItemCardapio } from './api'
import { lerDataDaBusca, marmitasParaIncluir } from './cardapioDoDia'

function produto(id: number, nome: string, mudancas: Partial<Produto> = {}): Produto {
  return { id, nome, descricao: null, preco: 20, tipo: TipoProduto.Marmita, ativo: true, ...mudancas }
}

function itemDoDia(produtoId: number): ItemCardapio {
  return { id: produtoId * 10, data: '2026-12-20', produtoId, nomeProduto: '', preco: 20, disponivel: true }
}

describe('marmitasParaIncluir', () => {
  it('oferece só marmitas ativas fora do cardápio do dia, por nome', () => {
    const produtos = [
      produto(1, 'Strogonoff'),
      produto(2, 'Feijoada'),
      produto(3, 'Suco', { tipo: TipoProduto.Bebida }),
      produto(4, 'Lasanha', { ativo: false }),
      produto(5, 'Árabe'),
    ]

    const opcoes = marmitasParaIncluir(produtos, [itemDoDia(1)])

    expect(opcoes.map((opcao) => opcao.nome)).toEqual(['Árabe', 'Feijoada'])
  })
})

describe('lerDataDaBusca', () => {
  it('usa a data da URL e, sem ela, o dia de hoje', () => {
    expect(lerDataDaBusca(new URLSearchParams('data=2026-12-25'), '2026-12-20')).toBe('2026-12-25')
    expect(lerDataDaBusca(new URLSearchParams(''), '2026-12-20')).toBe('2026-12-20')
  })
})
