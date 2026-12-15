/** Envelope `ItensPaginadosRespostaDto<T>` das listagens da API. */
export interface ItensPaginados<T> {
  itens: T[]
  pagina: number
  tamanhoPagina: number
  totalRegistros: number
  totalPaginas: number
}

/** Maior página aceita pelas listagens da API. */
export const TAMANHO_MAXIMO_PAGINA = 100

/**
 * Junta todas as páginas de uma listagem, em sequência. Serve às listas de
 * escolha (clientes, produtos) enquanto a API não tem pesquisa por nome.
 */
export async function carregarTodasAsPaginas<T>(
  buscarPagina: (pagina: number) => Promise<ItensPaginados<T>>,
): Promise<T[]> {
  const primeira = await buscarPagina(1)
  const itens = [...primeira.itens]

  for (let pagina = 2; pagina <= primeira.totalPaginas; pagina++) {
    const seguinte = await buscarPagina(pagina)
    itens.push(...seguinte.itens)
  }

  return itens
}
