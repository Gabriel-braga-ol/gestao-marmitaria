import type { RequisitarAutenticado } from '../autenticacao/requisicaoAutenticada'

export interface ResumoFormaPagamento {
  formaPagamento: number
  quantidade: number
  total: number
}

/** Corpo de `RelatorioFinanceiroRespostaDto`; todos os totais vêm calculados pela API. */
export interface RelatorioFinanceiro {
  dataInicial: string
  dataFinal: string
  totalPedidos: number
  pedidosPagos: number
  pedidosReembolsados: number
  totalPago: number
  totalReembolsado: number
  totalReembolsoPendente: number
  totalLiquido: number
  porFormaPagamento: ResumoFormaPagamento[]
}

/** Só Admin. Recorta os pedidos pela data de criação, em dias de Brasília (fim inclusivo). */
export function obterRelatorioFinanceiro(
  requisitarAutenticado: RequisitarAutenticado,
  periodo: { dataInicial: string; dataFinal: string },
  sinal?: AbortSignal,
): Promise<RelatorioFinanceiro> {
  return requisitarAutenticado<RelatorioFinanceiro>('/api/relatorios/financeiro', { consulta: periodo, sinal })
}
