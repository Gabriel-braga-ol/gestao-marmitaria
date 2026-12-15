import { ErroApi, requisitar } from './http'

export type SituacaoConexao =
  | { tipo: 'online' }
  | { tipo: 'exigeLogin' }
  | { tipo: 'respostaInesperada'; status: number }
  | { tipo: 'inacessivel' }

/**
 * Chama GET /api/status sem token. Como a rota é protegida, o 401 é o esperado:
 * se o navegador consegue ler esse status, a API respondeu e o CORS liberou a
 * origem. Um bloqueio de CORS (ou a API fora do ar) chega como `semConexao`.
 */
export async function verificarConexaoApi(sinal?: AbortSignal): Promise<SituacaoConexao> {
  try {
    await requisitar('/api/status', { sinal })

    return { tipo: 'online' }
  } catch (erro) {
    if (!(erro instanceof ErroApi)) throw erro

    const { detalhe } = erro

    if (detalhe.tipo === 'naoAutenticado') return { tipo: 'exigeLogin' }
    if (detalhe.tipo === 'semConexao') return { tipo: 'inacessivel' }

    return { tipo: 'respostaInesperada', status: detalhe.status }
  }
}
