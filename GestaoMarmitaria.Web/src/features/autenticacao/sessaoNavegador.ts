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

let tokenDaAba: string | null = null

// O access token fica só na memória da aba, nunca no localStorage. Fica fora do
// estado do React porque as chamadas em andamento precisam ver o token renovado
// na hora, sem esperar uma nova renderização.
export const tokenEmMemoria = {
  ler: (): string | null => tokenDaAba,
  gravar: (token: string | null): void => {
    tokenDaAba = token
  },
}
