import type { RequisitarAutenticado } from '../autenticacao/requisicaoAutenticada'

/** Corpo de `ItemCardapioRespostaDto`; nome e preço são os atuais do produto. */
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

/**
 * Só Admin. A API aceita só marmita ativa (400 com mensagem) e uma vez por dia (409).
 * `produtoId` vai como número cru: `0` (não escolhido) é recusado pela validação.
 */
export function incluirNoCardapio(
  requisitarAutenticado: RequisitarAutenticado,
  corpo: { data: string; produtoId: number },
): Promise<ItemCardapio> {
  return requisitarAutenticado<ItemCardapio>('/api/cardapio', { metodo: 'POST', corpo })
}

/** Os dois perfis; disponibilidade é um indicador, sem estoque. */
export function alterarDisponibilidade(
  requisitarAutenticado: RequisitarAutenticado,
  id: number,
  disponivel: boolean,
): Promise<void> {
  return requisitarAutenticado<void>(`/api/cardapio/${id}/disponibilidade`, {
    metodo: 'PATCH',
    corpo: { disponivel },
  })
}
