import { ErroApi, type ValorConsulta } from '../../compartilhado/http'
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

export const FormaPagamento = { Pix: 1, Dinheiro: 2, CartaoCredito: 3, CartaoDebito: 4 } as const

export type FormaPagamento = (typeof FormaPagamento)[keyof typeof FormaPagamento]

export const NOME_FORMA_PAGAMENTO: Record<number, string> = {
  1: 'Pix',
  2: 'Dinheiro',
  3: 'Cartão de crédito',
  4: 'Cartão de débito',
}

export interface HistoricoStatus {
  id: number
  statusAnterior: StatusPedido
  statusNovo: StatusPedido
  usuarioId: number | null
  usuarioNome: string | null
  dataAlteracao: string
}

/** `usuarioRegistro*` e `dataRegistro` vêm nulos em registros anteriores à auditoria. */
export interface Pagamento {
  id: number
  pedidoId: number
  formaPagamento: number
  valor: number
  dataPagamento: string
  usuarioRegistroId: number | null
  usuarioRegistroNome: string | null
  dataRegistro: string | null
}

export interface Reembolso {
  id: number
  pagamentoId: number
  valor: number
  dataReembolso: string
  usuarioRegistroId: number | null
  usuarioRegistroNome: string | null
  dataRegistro: string | null
}

export function obterPedido(
  requisitarAutenticado: RequisitarAutenticado,
  id: string,
  sinal?: AbortSignal,
): Promise<Pedido> {
  return requisitarAutenticado<Pedido>(`/api/pedidos/${encodeURIComponent(id)}`, { sinal })
}

export function obterHistorico(
  requisitarAutenticado: RequisitarAutenticado,
  id: string,
  sinal?: AbortSignal,
): Promise<HistoricoStatus[]> {
  return requisitarAutenticado<HistoricoStatus[]>(
    `/api/pedidos/${encodeURIComponent(id)}/historico`,
    { sinal },
  )
}

export function obterPagamento(
  requisitarAutenticado: RequisitarAutenticado,
  id: string,
  sinal?: AbortSignal,
): Promise<Pagamento | null> {
  return nuloSeNaoEncontrado(
    requisitarAutenticado<Pagamento>(`/api/pedidos/${encodeURIComponent(id)}/pagamento`, { sinal }),
  )
}

export function obterReembolso(
  requisitarAutenticado: RequisitarAutenticado,
  id: string,
  sinal?: AbortSignal,
): Promise<Reembolso | null> {
  return nuloSeNaoEncontrado(
    requisitarAutenticado<Reembolso>(`/api/pedidos/${encodeURIComponent(id)}/reembolso`, { sinal }),
  )
}

export function alterarStatus(
  requisitarAutenticado: RequisitarAutenticado,
  id: number,
  status: StatusPedido,
): Promise<void> {
  return requisitarAutenticado<void>(`/api/pedidos/${id}/status`, {
    metodo: 'PATCH',
    corpo: { status },
  })
}

/** Registra o pagamento integral; o valor (itens + taxa) é calculado pela API. */
export function registrarPagamento(
  requisitarAutenticado: RequisitarAutenticado,
  id: number,
  formaPagamento: FormaPagamento,
): Promise<Pagamento> {
  return requisitarAutenticado<Pagamento>(`/api/pedidos/${id}/pagamento`, {
    metodo: 'POST',
    corpo: { formaPagamento },
  })
}

/** Só Admin; sem corpo: a API copia o valor do pagamento. */
export function registrarReembolso(requisitarAutenticado: RequisitarAutenticado, id: number): Promise<Reembolso> {
  return requisitarAutenticado<Reembolso>(`/api/pedidos/${id}/reembolso`, { metodo: 'POST' })
}

// Pagamento e reembolso respondem 404 quando ainda não existem: para a tela,
// isso é ausência, não erro.
async function nuloSeNaoEncontrado<T>(requisicao: Promise<T>): Promise<T | null> {
  try {
    return await requisicao
  } catch (erro) {
    if (erro instanceof ErroApi && erro.detalhe.tipo === 'naoEncontrado') return null
    throw erro
  }
}

export interface CorpoNovoPedido {
  clienteId: number
  tipoEntrega: TipoEntrega
  enderecoEntrega: string | null
  observacoes: string | null
  itens: { produtoId: number; quantidade: number }[]
}

/** Cria o pedido; preços, nomes e taxa são definidos pela API e voltam na resposta. */
export function criarPedido(
  requisitarAutenticado: RequisitarAutenticado,
  corpo: CorpoNovoPedido,
): Promise<Pedido> {
  return requisitarAutenticado<Pedido>('/api/pedidos', { metodo: 'POST', corpo })
}
