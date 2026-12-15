// 'en-CA' formata como AAAA-MM-DD, o mesmo formato do DateOnly da API.
const diaBrasilia = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Dia atual em Brasília (AAAA-MM-DD), o mesmo "hoje" que a API usa no cardápio. */
export function hojeEmBrasilia(agora: Date = new Date()): string {
  return diaBrasilia.format(agora)
}
