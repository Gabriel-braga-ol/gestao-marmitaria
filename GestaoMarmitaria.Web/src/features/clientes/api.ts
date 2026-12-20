import type { ValorConsulta } from '../../compartilhado/http'
import {
  TAMANHO_MAXIMO_PAGINA,
  carregarTodasAsPaginas,
  type ItensPaginados,
} from '../../compartilhado/paginacao'
import type { RequisitarAutenticado } from '../autenticacao/requisicaoAutenticada'

/** Corpo de `ClienteRespostaDto`; o telefone vem só com dígitos. */
export interface Cliente {
  id: number
  nome: string
  telefone: string
  endereco: string | null
}

/** Corpo de `CriarClienteDto` e `AtualizarClienteDto` (mesmos campos e regras). */
export interface CorpoCliente {
  nome: string
  telefone: string
  endereco: string | null
}

export function listarClientes(
  requisitarAutenticado: RequisitarAutenticado,
  consulta: Record<string, ValorConsulta>,
  sinal?: AbortSignal,
): Promise<ItensPaginados<Cliente>> {
  return requisitarAutenticado<ItensPaginados<Cliente>>('/api/clientes', { consulta, sinal })
}

export function listarTodosOsClientes(
  requisitarAutenticado: RequisitarAutenticado,
  sinal?: AbortSignal,
): Promise<Cliente[]> {
  return carregarTodasAsPaginas((pagina) =>
    listarClientes(requisitarAutenticado, { pagina, tamanhoPagina: TAMANHO_MAXIMO_PAGINA }, sinal),
  )
}

export function obterCliente(
  requisitarAutenticado: RequisitarAutenticado,
  id: string,
  sinal?: AbortSignal,
): Promise<Cliente> {
  return requisitarAutenticado<Cliente>(`/api/clientes/${encodeURIComponent(id)}`, { sinal })
}

export function criarCliente(requisitarAutenticado: RequisitarAutenticado, corpo: CorpoCliente): Promise<Cliente> {
  return requisitarAutenticado<Cliente>('/api/clientes', { metodo: 'POST', corpo })
}

/** Só Admin. */
export function atualizarCliente(
  requisitarAutenticado: RequisitarAutenticado,
  id: number,
  corpo: CorpoCliente,
): Promise<void> {
  return requisitarAutenticado<void>(`/api/clientes/${id}`, { metodo: 'PUT', corpo })
}

/** Só Admin; cliente com pedidos responde 409 (o histórico não é apagado). */
export function excluirCliente(requisitarAutenticado: RequisitarAutenticado, id: number): Promise<void> {
  return requisitarAutenticado<void>(`/api/clientes/${id}`, { metodo: 'DELETE' })
}
