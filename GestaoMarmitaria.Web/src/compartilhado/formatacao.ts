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
