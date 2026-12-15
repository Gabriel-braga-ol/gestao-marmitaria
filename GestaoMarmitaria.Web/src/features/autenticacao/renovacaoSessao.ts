import { ErroApi } from '../../compartilhado/http'
import type { TokenResposta } from './api'
import type { ArmazenamentoSessao } from './armazenamentoSessao'

export type ExecutarComTrava = <T>(nome: string, acao: () => Promise<T>) => Promise<T>

interface DependenciasRenovacao {
  renovarNaApi: (refreshToken: string) => Promise<TokenResposta>
  armazenamento: ArmazenamentoSessao
  executarComTrava: ExecutarComTrava
  agora?: () => Date
}

const NOME_TRAVA = 'gestaoMarmitaria.renovacaoSessao'

/**
 * Cria a função que troca o refresh guardado por uma sessão nova. Ela devolve
 * `null` quando não há sessão a restaurar e lança `ErroApi` em falhas
 * transitórias (rede, 409), mantendo o refresh para uma próxima tentativa.
 *
 * O backend trata o uso repetido de um refresh como roubo e revoga a família
 * inteira. Por isso:
 * - chamadas simultâneas na mesma aba compartilham uma única promessa (o
 *   StrictMode, por exemplo, roda o efeito de inicialização duas vezes);
 * - entre abas, a trava serializa as renovações, e o refresh é relido dentro
 *   dela: a segunda aba usa o token que a primeira acabou de gravar.
 */
export function criarRenovadorSessao(dependencias: DependenciasRenovacao) {
  const { renovarNaApi, armazenamento, executarComTrava } = dependencias
  const agora = dependencias.agora ?? (() => new Date())

  let renovacaoEmAndamento: Promise<TokenResposta | null> | null = null

  async function renovarComTrava(): Promise<TokenResposta | null> {
    return executarComTrava(NOME_TRAVA, async () => {
      const guardado = armazenamento.ler()

      if (guardado === null) return null

      if (refreshExpirou(guardado.refreshExpiraEm, agora())) {
        armazenamento.limpar()
        return null
      }

      try {
        const sessao = await renovarNaApi(guardado.refreshToken)

        armazenamento.gravar(sessao)
        return sessao
      } catch (erro) {
        // 401 = refresh inválido, expirado ou família revogada: não há o que repetir.
        if (erro instanceof ErroApi && erro.detalhe.tipo === 'naoAutenticado') {
          armazenamento.limpar()
          return null
        }

        throw erro
      }
    })
  }

  return function renovarSessao(): Promise<TokenResposta | null> {
    renovacaoEmAndamento ??= renovarComTrava().finally(() => {
      renovacaoEmAndamento = null
    })

    return renovacaoEmAndamento
  }
}

/** Web Locks quando o navegador oferece; sem ela, só vale o single-flight da aba. */
export const executarComTravaDoNavegador: ExecutarComTrava = (nome, acao) => {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(nome, acao)
  }

  return acao()
}

function refreshExpirou(refreshExpiraEm: string, agora: Date): boolean {
  const expiraEm = Date.parse(refreshExpiraEm)

  // Data ilegível: deixa a API decidir em vez de descartar a sessão aqui.
  return !Number.isNaN(expiraEm) && expiraEm <= agora.getTime()
}
