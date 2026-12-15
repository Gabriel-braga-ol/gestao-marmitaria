import { ErroApi, interpretarErro, type OpcoesRequisicao } from '../../compartilhado/http'
import type { TokenResposta } from './api'

export type Requisitar = <T>(caminho: string, opcoes?: OpcoesRequisicao) => Promise<T>

/** O token vem da sessão: quem chama não o informa. */
export type OpcoesRequisicaoAutenticada = Omit<OpcoesRequisicao, 'token'>

export type RequisitarAutenticado = <T>(
  caminho: string,
  opcoes?: OpcoesRequisicaoAutenticada,
) => Promise<T>

interface DependenciasRequisicaoAutenticada {
  requisitar: Requisitar
  renovarSessao: () => Promise<TokenResposta | null>
  lerToken: () => string | null
  aoRenovar: (sessao: TokenResposta) => void
  aoEncerrar: () => void
}

/**
 * Cria a função que chama a API com o access token da sessão. Num `401`, renova
 * a sessão e repete a chamada uma única vez; se a repetição também falhar, o
 * erro sobe, sem laço. Se não houver sessão a renovar, encerra a sessão local.
 *
 * Fica fora do `requisitar` para que ele, usado também pelo `/renovar`, não
 * dependa da sessão do navegador nem possa disparar uma renovação dentro de outra.
 */
export function criarRequisicaoAutenticada(
  dependencias: DependenciasRequisicaoAutenticada,
): RequisitarAutenticado {
  const { requisitar, renovarSessao, lerToken, aoRenovar, aoEncerrar } = dependencias

  async function obterTokenRenovado(tokenRecusado: string, erroOriginal: ErroApi): Promise<string> {
    const tokenAtual = lerToken()

    // Outra chamada já renovou enquanto esta estava no ar: renovar de novo só
    // gastaria uma rotação do refresh.
    if (tokenAtual !== null && tokenAtual !== tokenRecusado) return tokenAtual

    const sessao = await renovarSessao()

    if (sessao === null) {
      aoEncerrar()
      throw erroOriginal
    }

    aoRenovar(sessao)
    return sessao.token
  }

  return async function requisitarAutenticado<T>(
    caminho: string,
    opcoes: OpcoesRequisicaoAutenticada = {},
  ): Promise<T> {
    const tokenUsado = lerToken()

    if (tokenUsado === null) throw interpretarErro(401, undefined, null)

    try {
      return await requisitar<T>(caminho, { ...opcoes, token: tokenUsado })
    } catch (erro) {
      if (!ehNaoAutenticado(erro)) throw erro

      const tokenRenovado = await obterTokenRenovado(tokenUsado, erro)

      return requisitar<T>(caminho, { ...opcoes, token: tokenRenovado })
    }
  }
}

const MARGEM_ANTES_DO_EXP_MS = 60_000

// Todo agendamento parte de um token recém-emitido (5 a 60 minutos de vida), então
// um atraso menor que isso só aparece com o relógio do navegador adiantado. O piso
// evita que esse desvio vire uma sequência de renovações imediatas.
const ATRASO_MINIMO_MS = 60_000

// Acima disso o setTimeout transborda e dispara na hora.
const ATRASO_MAXIMO_MS = 2_147_483_647

/**
 * Quanto esperar para renovar antes do `exp` do access token. Devolve `null` se
 * a data for ilegível: aí só o `401` dispara a renovação.
 */
export function calcularAtrasoRenovacao(expiraEm: string, agora: Date): number | null {
  const expiracao = Date.parse(expiraEm)

  if (Number.isNaN(expiracao)) return null

  const atraso = expiracao - MARGEM_ANTES_DO_EXP_MS - agora.getTime()

  return Math.min(ATRASO_MAXIMO_MS, Math.max(ATRASO_MINIMO_MS, atraso))
}

function ehNaoAutenticado(erro: unknown): erro is ErroApi {
  return erro instanceof ErroApi && erro.detalhe.tipo === 'naoAutenticado'
}
