import { describe, expect, it } from 'vitest'
import type { ItemCardapio } from '../cardapio/api'
import { TipoProduto, type Produto } from '../produtos/api'
import { TipoEntrega } from './api'
import {
  montarCorpoPedido,
  montarOpcoesDeItens,
  separarErrosDosItens,
  type FormularioPedido,
} from './novoPedido'

function itemCardapio(produtoId: number, nome: string, disponivel = true): ItemCardapio {
  return { id: produtoId * 10, data: '2026-12-15', produtoId, nomeProduto: nome, preco: 20, disponivel }
}

function produto(id: number, nome: string, tipo: TipoProduto, ativo = true): Produto {
  return { id, nome, descricao: null, preco: 5, tipo, ativo }
}

const formularioBase: FormularioPedido = {
  clienteId: '3',
  tipoEntrega: TipoEntrega.Retirada,
  enderecoEntrega: '',
  observacoes: '',
  quantidades: {},
}

describe('montarOpcoesDeItens', () => {
  it('oferece marmitas disponíveis no cardápio e bebidas ativas, em ordem de nome', () => {
    const opcoes = montarOpcoesDeItens(
      [itemCardapio(1, 'Frango'), itemCardapio(2, 'Peixe', false)],
      [
        produto(1, 'Frango', TipoProduto.Marmita),
        produto(5, 'Suco', TipoProduto.Bebida),
        produto(6, 'Água', TipoProduto.Bebida),
        produto(7, 'Refrigerante', TipoProduto.Bebida, false),
      ],
    )

    expect(opcoes.map((opcao) => opcao.nome)).toEqual(['Frango', 'Água', 'Suco'])
  })

  it('não oferece marmita ativa que não está no cardápio do dia', () => {
    const opcoes = montarOpcoesDeItens([], [produto(1, 'Frango', TipoProduto.Marmita)])

    expect(opcoes).toEqual([])
  })
})

describe('montarCorpoPedido', () => {
  it('envia só os produtos com quantidade e retirada sem endereço', () => {
    const corpo = montarCorpoPedido({
      ...formularioBase,
      enderecoEntrega: 'Rua que não deve ir',
      observacoes: '  sem cebola ',
      quantidades: { 1: '2', 5: '', 6: '0' },
    })

    expect(corpo).toEqual({
      clienteId: 3,
      tipoEntrega: TipoEntrega.Retirada,
      enderecoEntrega: null,
      observacoes: 'sem cebola',
      itens: [{ produtoId: 1, quantidade: 2 }],
    })
  })

  it('na entrega envia o endereço, ou nulo para a API recusar por campo', () => {
    const comEndereco = montarCorpoPedido({
      ...formularioBase,
      tipoEntrega: TipoEntrega.Entrega,
      enderecoEntrega: ' Rua A, 10 ',
    })
    const semEndereco = montarCorpoPedido({ ...formularioBase, tipoEntrega: TipoEntrega.Entrega })

    expect(comEndereco.enderecoEntrega).toBe('Rua A, 10')
    expect(semEndereco.enderecoEntrega).toBeNull()
  })

  it('repassa cliente ausente e quantidade fora do limite para a API validar', () => {
    const corpo = montarCorpoPedido({ ...formularioBase, clienteId: '', quantidades: { 1: '150' } })

    expect(corpo.clienteId).toBe(0)
    expect(corpo.itens).toEqual([{ produtoId: 1, quantidade: 150 }])
  })
})

describe('separarErrosDosItens', () => {
  it('leva o erro de cada posição para o produto enviado nela', () => {
    const erros = separarErrosDosItens(
      {
        'itens[1].quantidade': ['A quantidade deve estar entre 1 e 100.'],
        itens: ['O pedido não pode conter produtos repetidos.'],
        enderecoEntrega: ['O endereço é obrigatório para entrega.'],
      },
      [
        { produtoId: 4, quantidade: 1 },
        { produtoId: 9, quantidade: 150 },
      ],
    )

    expect(erros.porProduto).toEqual({ 9: ['A quantidade deve estar entre 1 e 100.'] })
    expect(erros.demais).toEqual({
      itens: ['O pedido não pode conter produtos repetidos.'],
      enderecoEntrega: ['O endereço é obrigatório para entrega.'],
    })
  })

  it('mantém nos demais um erro de posição que não foi enviada', () => {
    const erros = separarErrosDosItens({ 'itens[5].produtoId': ['inválido'] }, [])

    expect(erros.demais).toEqual({ 'itens[5].produtoId': ['inválido'] })
  })
})
