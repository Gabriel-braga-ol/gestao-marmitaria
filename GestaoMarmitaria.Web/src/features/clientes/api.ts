import {
  TAMANHO_MAXIMO_PAGINA,
  carregarTodasAsPaginas,
  type ItensPaginados,
} from '../../compartilhado/paginacao'
import type { RequisitarAutenticado } from '../autenticacao/requisicaoAutenticada'

export interface Cliente {
  id: number
  nome: string
  telefone: string
  endereco: string | null
}

export function listarTodosOsClientes(
  requisitarAutenticado: RequisitarAutenticado,
  sinal?: AbortSignal,
): Promise<Cliente[]> {
  return carregarTodasAsPaginas((pagina) =>
    requisitarAutenticado<ItensPaginados<Cliente>>('/api/clientes', {
      consulta: { pagina, tamanhoPagina: TAMANHO_MAXIMO_PAGINA },
      sinal,
    }),
  )
}
