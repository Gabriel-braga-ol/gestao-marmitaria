import type { ValorConsulta } from '../../compartilhado/http'
import {
  TAMANHO_MAXIMO_PAGINA,
  carregarTodasAsPaginas,
  type ItensPaginados,
} from '../../compartilhado/paginacao'
import type { RequisitarAutenticado } from '../autenticacao/requisicaoAutenticada'

export const TipoProduto = { Marmita: 1, Bebida: 2 } as const

export type TipoProduto = (typeof TipoProduto)[keyof typeof TipoProduto]

export const NOME_TIPO_PRODUTO: Record<TipoProduto, string> = {
  1: 'Marmita',
  2: 'Bebida',
}

export interface Produto {
  id: number
  nome: string
  descricao: string | null
  preco: number
  tipo: TipoProduto
  ativo: boolean
}

/** Corpo de `CriarProdutoDto`: produto novo nasce ativo. */
export interface CorpoNovoProduto {
  nome: string
  descricao: string | null
  preco: number
  /** Número cru: `0` (não escolhido) é recusado pela API com mensagem própria. */
  tipo: number
}

/** Corpo de `AtualizarProdutoDto`, que também decide se o produto está ativo. */
export interface CorpoAtualizacaoProduto extends CorpoNovoProduto {
  ativo: boolean
}

export function listarProdutos(
  requisitarAutenticado: RequisitarAutenticado,
  consulta: Record<string, ValorConsulta>,
  sinal?: AbortSignal,
): Promise<ItensPaginados<Produto>> {
  return requisitarAutenticado<ItensPaginados<Produto>>('/api/produtos', { consulta, sinal })
}

export function listarTodosOsProdutos(
  requisitarAutenticado: RequisitarAutenticado,
  sinal?: AbortSignal,
): Promise<Produto[]> {
  return carregarTodasAsPaginas((pagina) =>
    listarProdutos(requisitarAutenticado, { pagina, tamanhoPagina: TAMANHO_MAXIMO_PAGINA }, sinal),
  )
}

export function obterProduto(
  requisitarAutenticado: RequisitarAutenticado,
  id: string,
  sinal?: AbortSignal,
): Promise<Produto> {
  return requisitarAutenticado<Produto>(`/api/produtos/${encodeURIComponent(id)}`, { sinal })
}

/** Só Admin. */
export function criarProduto(requisitarAutenticado: RequisitarAutenticado, corpo: CorpoNovoProduto): Promise<Produto> {
  return requisitarAutenticado<Produto>('/api/produtos', { metodo: 'POST', corpo })
}

/** Só Admin; trocar o tipo de produto que está no cardápio responde 409. */
export function atualizarProduto(
  requisitarAutenticado: RequisitarAutenticado,
  id: number,
  corpo: CorpoAtualizacaoProduto,
): Promise<void> {
  return requisitarAutenticado<void>(`/api/produtos/${id}`, { metodo: 'PUT', corpo })
}

/** Só Admin; produto em pedidos ou no cardápio responde 409 (o histórico não é apagado). */
export function excluirProduto(requisitarAutenticado: RequisitarAutenticado, id: number): Promise<void> {
  return requisitarAutenticado<void>(`/api/produtos/${id}`, { metodo: 'DELETE' })
}
