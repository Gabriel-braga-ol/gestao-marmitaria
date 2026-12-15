import { describe, expect, it } from 'vitest'
import { StatusPedido, type Pagamento, type Reembolso } from './api'
import { podeRegistrarPagamento, reembolsoPendente } from './regrasPagamento'

const pagamento: Pagamento = {
  id: 1,
  pedidoId: 1,
  formaPagamento: 1,
  valor: 30,
  dataPagamento: '2026-12-15T12:00:00Z',
  usuarioRegistroId: 1,
  usuarioRegistroNome: 'Admin',
  dataRegistro: '2026-12-15T12:00:00Z',
}

const reembolso: Reembolso = {
  id: 1,
  pagamentoId: 1,
  valor: 30,
  dataReembolso: '2026-12-15T13:00:00Z',
  usuarioRegistroId: 1,
  usuarioRegistroNome: 'Admin',
  dataRegistro: '2026-12-15T13:00:00Z',
}

describe('podeRegistrarPagamento', () => {
  it('permite pagar pedido sem pagamento em qualquer status, exceto Cancelado', () => {
    const permitidos = Object.values(StatusPedido).filter((status) => podeRegistrarPagamento(status, null))

    expect(permitidos).not.toContain(StatusPedido.Cancelado)
    expect(permitidos).toHaveLength(5)
  })

  it('não permite um segundo pagamento', () => {
    expect(podeRegistrarPagamento(StatusPedido.Entregue, pagamento)).toBe(false)
  })
})

describe('reembolsoPendente', () => {
  it('é pendente quando o pedido está cancelado, pago e sem reembolso', () => {
    expect(reembolsoPendente(StatusPedido.Cancelado, pagamento, null)).toBe(true)
  })

  it('não é pendente sem pagamento, já reembolsado ou fora de Cancelado', () => {
    expect(reembolsoPendente(StatusPedido.Cancelado, null, null)).toBe(false)
    expect(reembolsoPendente(StatusPedido.Cancelado, pagamento, reembolso)).toBe(false)
    expect(reembolsoPendente(StatusPedido.Entregue, pagamento, null)).toBe(false)
  })
})
