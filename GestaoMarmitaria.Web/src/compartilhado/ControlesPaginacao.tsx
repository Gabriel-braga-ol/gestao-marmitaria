import type { ItensPaginados } from './paginacao'

interface PropsPaginacao {
  pagina: ItensPaginados<unknown>
  /** Nome do registro no singular e no plural, para o total ("1 pedido", "3 pedidos"). */
  nomes: readonly [singular: string, plural: string]
  aoMudarPagina: (pagina: number) => void
}

export function Paginacao({ pagina, nomes, aoMudarPagina }: PropsPaginacao) {
  const [singular, plural] = nomes

  return (
    <nav className="paginacao" aria-label="Paginação">
      <button type="button" disabled={pagina.pagina <= 1} onClick={() => aoMudarPagina(pagina.pagina - 1)}>
        Anterior
      </button>
      <span>
        Página {pagina.pagina} de {pagina.totalPaginas} · {pagina.totalRegistros}{' '}
        {pagina.totalRegistros === 1 ? singular : plural}
      </span>
      <button
        type="button"
        disabled={pagina.pagina >= pagina.totalPaginas}
        onClick={() => aoMudarPagina(pagina.pagina + 1)}
      >
        Próxima
      </button>
    </nav>
  )
}

/** A API devolve página vazia, sem erro, quando ela passa da última. */
export function PaginaAlemDaUltima({ nome, aoVoltar }: { nome: string; aoVoltar: () => void }) {
  return (
    <p>
      Nenhum {nome} nesta página.{' '}
      <button type="button" onClick={aoVoltar}>
        Ir para a primeira página
      </button>
    </p>
  )
}
