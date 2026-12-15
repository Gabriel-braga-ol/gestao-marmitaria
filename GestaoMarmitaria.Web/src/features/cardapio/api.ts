import type { RequisitarAutenticado } from '../autenticacao/requisicaoAutenticada'

export interface ItemCardapio {
  id: number
  data: string
  produtoId: number
  nomeProduto: string
  preco: number
  disponivel: boolean
}

/** Cardápio de um dia (AAAA-MM-DD, em Brasília), ordenado pelo nome do produto. */
export function obterCardapio(
  requisitarAutenticado: RequisitarAutenticado,
  data: string,
  sinal?: AbortSignal,
): Promise<ItemCardapio[]> {
  return requisitarAutenticado<ItemCardapio[]>('/api/cardapio', { consulta: { data }, sinal })
}
