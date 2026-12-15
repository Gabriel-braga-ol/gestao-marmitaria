import { describe, expect, it } from 'vitest'
import { StatusPedido, TipoEntrega } from './api'
import { podeCancelar, proximoStatus } from './fluxoStatus'

const { Novo, EmPreparo, Pronto, SaiuParaEntrega, Entregue, Cancelado } = StatusPedido

describe('proximoStatus', () => {
  it('segue o fluxo de entrega até Entregue', () => {
    const passos = [Novo, EmPreparo, Pronto, SaiuParaEntrega]
    const proximos = passos.map((status) => proximoStatus(status, TipoEntrega.Entrega))

    expect(proximos).toEqual([EmPreparo, Pronto, SaiuParaEntrega, Entregue])
  })

  it('na retirada vai de Pronto direto para Entregue', () => {
    expect(proximoStatus(Pronto, TipoEntrega.Retirada)).toBe(Entregue)
  })

  it('não avança pedido entregue ou cancelado', () => {
    expect(proximoStatus(Entregue, TipoEntrega.Entrega)).toBeNull()
    expect(proximoStatus(Cancelado, TipoEntrega.Retirada)).toBeNull()
  })
})

describe('podeCancelar', () => {
  it('só permite cancelar em Novo ou Em preparo', () => {
    const cancelaveis = Object.values(StatusPedido).filter(podeCancelar)

    expect(cancelaveis).toEqual([Novo, EmPreparo])
  })
})
