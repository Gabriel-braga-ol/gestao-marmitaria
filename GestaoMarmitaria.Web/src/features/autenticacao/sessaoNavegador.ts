import { renovarNaApi } from './api'
import { criarArmazenamentoSessao } from './armazenamentoSessao'
import { criarRenovadorSessao, executarComTravaDoNavegador } from './renovacaoSessao'

// Instâncias únicas por aba, fora dos componentes: o single-flight só funciona
// se todas as chamadas (inclusive as duplicadas pelo StrictMode) usarem a mesma.
export const armazenamentoSessao = criarArmazenamentoSessao(window.localStorage)

export const renovarSessao = criarRenovadorSessao({
  renovarNaApi,
  armazenamento: armazenamentoSessao,
  executarComTrava: executarComTravaDoNavegador,
})
