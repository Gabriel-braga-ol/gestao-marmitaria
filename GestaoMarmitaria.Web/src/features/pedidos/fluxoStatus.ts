import { StatusPedido, TipoEntrega } from './api'

// Espelha `RegrasStatusPedido` do backend só para decidir quais botões mostrar.
// Quem decide é a API: uma transição recusada volta como 409 e aparece na tela.

/** Próximo passo do andamento, ou `null` quando não há avanço possível. */
export function proximoStatus(status: StatusPedido, tipoEntrega: TipoEntrega): StatusPedido | null {
  switch (status) {
    case StatusPedido.Novo:
      return StatusPedido.EmPreparo
    case StatusPedido.EmPreparo:
      return StatusPedido.Pronto
    case StatusPedido.Pronto:
      return tipoEntrega === TipoEntrega.Entrega ? StatusPedido.SaiuParaEntrega : StatusPedido.Entregue
    case StatusPedido.SaiuParaEntrega:
      return StatusPedido.Entregue
    default:
      return null
  }
}

export function podeCancelar(status: StatusPedido): boolean {
  return status === StatusPedido.Novo || status === StatusPedido.EmPreparo
}
