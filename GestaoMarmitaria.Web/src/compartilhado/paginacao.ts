/** Envelope `ItensPaginadosRespostaDto<T>` das listagens da API. */
export interface ItensPaginados<T> {
  itens: T[]
  pagina: number
  tamanhoPagina: number
  totalRegistros: number
  totalPaginas: number
}
