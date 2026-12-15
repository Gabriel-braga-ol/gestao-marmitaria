import type { ValorConsulta } from '../../compartilhado/http'

export const CAMPOS_FILTRO = [
  'status',
  'clienteId',
  'dataInicial',
  'dataFinal',
  'pago',
  'reembolsoPendente',
] as const

export type CampoFiltro = (typeof CAMPOS_FILTRO)[number]

/**
 * Filtros como texto, do jeito que estão na URL e no formulário. A tela não os
 * valida: a API é a fonte das regras (período invertido, status, cliente) e os
 * erros dela voltam por campo. Campo vazio significa "não filtrar".
 */
export type FiltrosPedidos = Record<CampoFiltro, string>

export const FILTROS_VAZIOS: FiltrosPedidos = {
  status: '',
  clienteId: '',
  dataInicial: '',
  dataFinal: '',
  pago: '',
  reembolsoPendente: '',
}

export function lerFiltros(parametros: URLSearchParams): FiltrosPedidos {
  const filtros = { ...FILTROS_VAZIOS }

  for (const campo of CAMPOS_FILTRO) {
    filtros[campo] = parametros.get(campo)?.trim() ?? ''
  }

  return filtros
}

/** Consulta enviada à API: só os filtros preenchidos e a página, quando houver. */
export function montarConsulta(parametros: URLSearchParams): Record<string, ValorConsulta> {
  const consulta: Record<string, ValorConsulta> = {}

  for (const [campo, valor] of Object.entries(lerFiltros(parametros))) {
    if (valor !== '') consulta[campo] = valor
  }

  const pagina = parametros.get('pagina')?.trim()
  if (pagina) consulta.pagina = pagina

  return consulta
}

/**
 * Parâmetros da URL para os filtros e a página. A página 1 fica implícita, para
 * que aplicar filtros novos sempre volte ao início da lista.
 */
export function montarParametros(filtros: FiltrosPedidos, pagina = 1): URLSearchParams {
  const parametros = new URLSearchParams()

  for (const campo of CAMPOS_FILTRO) {
    const valor = filtros[campo].trim()
    if (valor !== '') parametros.set(campo, valor)
  }

  if (pagina > 1) parametros.set('pagina', String(pagina))

  return parametros
}
