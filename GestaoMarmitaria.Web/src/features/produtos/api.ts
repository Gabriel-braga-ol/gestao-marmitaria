import {
  TAMANHO_MAXIMO_PAGINA,
  carregarTodasAsPaginas,
  type ItensPaginados,
} from '../../compartilhado/paginacao'
import type { RequisitarAutenticado } from '../autenticacao/requisicaoAutenticada'

export const TipoProduto = { Marmita: 1, Bebida: 2 } as const

export type TipoProduto = (typeof TipoProduto)[keyof typeof TipoProduto]

export interface Produto {
  id: number
  nome: string
  descricao: string | null
  preco: number
  tipo: TipoProduto
  ativo: boolean
}

export function listarTodosOsProdutos(
  requisitarAutenticado: RequisitarAutenticado,
  sinal?: AbortSignal,
): Promise<Produto[]> {
  return carregarTodasAsPaginas((pagina) =>
    requisitarAutenticado<ItensPaginados<Produto>>('/api/produtos', {
      consulta: { pagina, tamanhoPagina: TAMANHO_MAXIMO_PAGINA },
      sinal,
    }),
  )
}
