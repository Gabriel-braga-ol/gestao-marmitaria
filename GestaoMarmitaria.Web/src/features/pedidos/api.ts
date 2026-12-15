import type { ValorConsulta } from '../../compartilhado/http'
import type { ItensPaginados } from '../../compartilhado/paginacao'
import type { RequisitarAutenticado } from '../autenticacao/requisicaoAutenticada'

// Os enums chegam como número (a API não usa JsonStringEnumConverter) e seguem
// a numeração do backend, que não pode ser renumerada.
export const StatusPedido = {
  Novo: 1,
  EmPreparo: 2,
  Pronto: 3,
  SaiuParaEntrega: 4,
  Entregue: 5,
  Cancelado: 6,
} as const

export type StatusPedido = (typeof StatusPedido)[keyof typeof StatusPedido]

export const NOME_STATUS: Record<StatusPedido, string> = {
  1: 'Novo',
  2: 'Em preparo',
  3: 'Pronto',
  4: 'Saiu para entrega',
  5: 'Entregue',
  6: 'Cancelado',
}

export const TipoEntrega = { Entrega: 1, Retirada: 2 } as const

export type TipoEntrega = (typeof TipoEntrega)[keyof typeof TipoEntrega]

export const NOME_TIPO_ENTREGA: Record<TipoEntrega, string> = {
  1: 'Entrega',
  2: 'Retirada',
}

export interface ItemPedido {
  id: number
  produtoId: number
  nomeProduto: string
  quantidade: number
  precoUnitario: number
  subtotal: number
}

/** Corpo de `PedidoRespostaDto`; `total` já vem calculado pela API. */
export interface Pedido {
  id: number
  clienteId: number
  /** Nome atual do cadastro, não uma cópia histórica como o dos itens. */
  nomeCliente: string
  dataCriacao: string
  tipoEntrega: TipoEntrega
  enderecoEntrega: string | null
  taxaEntrega: number
  observacoes: string | null
  status: StatusPedido
  itens: ItemPedido[]
  total: number
}

export function listarPedidos(
  requisitarAutenticado: RequisitarAutenticado,
  consulta: Record<string, ValorConsulta>,
  sinal?: AbortSignal,
): Promise<ItensPaginados<Pedido>> {
  return requisitarAutenticado<ItensPaginados<Pedido>>('/api/pedidos', { consulta, sinal })
}
