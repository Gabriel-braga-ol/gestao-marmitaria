import { describe, expect, it, vi } from 'vitest'
import { carregarTodasAsPaginas, type ItensPaginados } from './paginacao'

function pagina(numero: number, itens: number[], totalPaginas: number): ItensPaginados<number> {
  return { itens, pagina: numero, tamanhoPagina: 2, totalRegistros: totalPaginas * 2, totalPaginas }
}

describe('carregarTodasAsPaginas', () => {
  it('junta as páginas na ordem', async () => {
    const buscarPagina = vi.fn(async (numero: number) =>
      pagina(numero, [numero * 10, numero * 10 + 1], 3),
    )

    await expect(carregarTodasAsPaginas(buscarPagina)).resolves.toEqual([10, 11, 20, 21, 30, 31])
    expect(buscarPagina).toHaveBeenCalledTimes(3)
  })

  it('faz uma única chamada quando a lista está vazia', async () => {
    const buscarPagina = vi.fn(async () => pagina(1, [], 0))

    await expect(carregarTodasAsPaginas(buscarPagina)).resolves.toEqual([])
    expect(buscarPagina).toHaveBeenCalledTimes(1)
  })
})
