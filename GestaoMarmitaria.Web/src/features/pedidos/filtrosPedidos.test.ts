import { describe, expect, it } from 'vitest'
import { FILTROS_VAZIOS, lerFiltros, montarConsulta, montarParametros } from './filtrosPedidos'

describe('lerFiltros', () => {
  it('lê os filtros da URL e deixa vazios os ausentes', () => {
    const filtros = lerFiltros(new URLSearchParams('status=2&dataInicial=2026-12-01&pago=true'))

    expect(filtros).toEqual({
      ...FILTROS_VAZIOS,
      status: '2',
      dataInicial: '2026-12-01',
      pago: 'true',
    })
  })

  it('ignora parâmetros que não são filtros', () => {
    expect(lerFiltros(new URLSearchParams('pagina=3&outro=x'))).toEqual(FILTROS_VAZIOS)
  })
})

describe('montarConsulta', () => {
  it('envia só os filtros preenchidos e a página', () => {
    const consulta = montarConsulta(
      new URLSearchParams('status=6&clienteId=&reembolsoPendente=true&pagina=2'),
    )

    expect(consulta).toEqual({ status: '6', reembolsoPendente: 'true', pagina: '2' })
  })

  it('repassa valores inválidos para a API responder com o erro do campo', () => {
    expect(montarConsulta(new URLSearchParams('clienteId=0&pagina=abc'))).toEqual({
      clienteId: '0',
      pagina: 'abc',
    })
  })

  it('não envia nada sem filtros nem página', () => {
    expect(montarConsulta(new URLSearchParams())).toEqual({})
  })
})

describe('montarParametros', () => {
  it('omite filtros vazios e a página 1', () => {
    const parametros = montarParametros({ ...FILTROS_VAZIOS, status: '1', clienteId: ' 7 ' })

    expect(parametros.toString()).toBe('status=1&clienteId=7')
  })

  it('inclui a página a partir da segunda', () => {
    const parametros = montarParametros({ ...FILTROS_VAZIOS, pago: 'false' }, 3)

    expect(parametros.toString()).toBe('pago=false&pagina=3')
  })

  it('faz o caminho de volta pela URL sem perder filtros', () => {
    const filtros = {
      status: '4',
      clienteId: '12',
      dataInicial: '2026-12-01',
      dataFinal: '2026-12-15',
      pago: 'true',
      reembolsoPendente: 'false',
    }

    expect(lerFiltros(montarParametros(filtros, 2))).toEqual(filtros)
  })
})
