import { TipoProduto, type Produto } from '../produtos/api'
import type { ItemCardapio } from './api'

/**
 * Marmitas ativas que ainda não estão no cardápio do dia, por nome.
 * Só monta a lista de escolha: a API revalida tipo, situação e duplicidade.
 */
export function marmitasParaIncluir(produtos: Produto[], itensDoDia: ItemCardapio[]): Produto[] {
  const jaNoCardapio = new Set(itensDoDia.map((item) => item.produtoId))

  return produtos
    .filter((produto) => produto.tipo === TipoProduto.Marmita && produto.ativo && !jaNoCardapio.has(produto.id))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

/** A data vem da URL como está (a API valida); sem ela, vale o dia de hoje em Brasília. */
export function lerDataDaBusca(parametros: URLSearchParams, hoje: string): string {
  return parametros.get('data') || hoje
}
