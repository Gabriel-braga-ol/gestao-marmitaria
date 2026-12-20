export interface PeriodoRelatorio {
  dataInicial: string
  dataFinal: string
}

export const CAMPOS_PERIODO = ['dataInicial', 'dataFinal'] as const

/** Do primeiro dia do mês até hoje (AAAA-MM-DD, em Brasília): só o ponto de partida da tela. */
export function periodoPadrao(hoje: string): PeriodoRelatorio {
  return { dataInicial: `${hoje.slice(0, 8)}01`, dataFinal: hoje }
}

/**
 * Sem período na URL, vale o padrão. Com ele, as datas vão como estão, até vazias:
 * data ausente e período invertido são erros da API, mostrados junto ao campo.
 */
export function lerPeriodo(parametros: URLSearchParams, hoje: string): PeriodoRelatorio {
  if (!parametros.has('dataInicial') && !parametros.has('dataFinal')) return periodoPadrao(hoje)

  return {
    dataInicial: parametros.get('dataInicial') ?? '',
    dataFinal: parametros.get('dataFinal') ?? '',
  }
}
