const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

// As datas de negócio são exibidas no horário de Brasília, como a API as filtra,
// e não no fuso de quem abre a tela.
const dataHoraBrasilia = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
  timeStyle: 'short',
})

export function formatarMoeda(valor: number): string {
  return moeda.format(valor)
}

/** Recebe a data UTC da API (ISO 8601) e devolve dia e hora de Brasília. */
export function formatarDataHora(dataUtc: string): string {
  const data = new Date(dataUtc)

  return Number.isNaN(data.getTime()) ? dataUtc : dataHoraBrasilia.format(data)
}

/**
 * A API guarda o telefone só com dígitos (DDD + número); exibe com máscara.
 * Qualquer outro formato volta como veio, para não esconder um dado inesperado.
 */
export function formatarTelefone(telefone: string): string {
  const partes = /^(\d{2})(\d{4,5})(\d{4})$/.exec(telefone)
  if (partes === null) return telefone

  const [, ddd, prefixo, final] = partes
  return `(${ddd}) ${prefixo}-${final}`
}

/** Data sem horário da API (`DateOnly`, AAAA-MM-DD) como DD/MM/AAAA; outro formato volta como veio. */
export function formatarData(data: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data)
  if (partes === null) return data

  const [, ano, mes, dia] = partes
  return `${dia}/${mes}/${ano}`
}
