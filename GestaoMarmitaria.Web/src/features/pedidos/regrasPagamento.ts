import { StatusPedido, type Pagamento, type Reembolso } from './api'

// Espelha as regras do backend só para decidir quais botões mostrar. Quem decide
// é a API: um registro recusado volta como 409 e aparece na tela.

/** Um pagamento integral por pedido, em qualquer status exceto Cancelado. */
export function podeRegistrarPagamento(status: StatusPedido, pagamento: Pagamento | null): boolean {
  return pagamento === null && status !== StatusPedido.Cancelado
}

/** Pendente = cancelado, com pagamento e ainda sem reembolso (`RegrasReembolso`). */
export function reembolsoPendente(
  status: StatusPedido,
  pagamento: Pagamento | null,
  reembolso: Reembolso | null,
): boolean {
  return status === StatusPedido.Cancelado && pagamento !== null && reembolso === null
}
