import { URL_API } from './config'

export type SituacaoConexao =
  | { tipo: 'online' }
  | { tipo: 'exigeLogin' }
  | { tipo: 'respostaInesperada'; status: number }
  | { tipo: 'inacessivel' }

/**
 * Chama GET /api/status sem token. Como a rota é protegida, o 401 é o esperado:
 * se o navegador consegue ler esse status, a API respondeu e o CORS liberou a
 * origem. Um bloqueio de CORS (ou a API fora do ar) faz o fetch lançar erro,
 * sem expor o status.
 */
export async function verificarConexaoApi(sinal?: AbortSignal): Promise<SituacaoConexao> {
  try {
    const resposta = await fetch(`${URL_API}/api/status`, { signal: sinal })

    if (resposta.ok) return { tipo: 'online' }
    if (resposta.status === 401) return { tipo: 'exigeLogin' }

    return { tipo: 'respostaInesperada', status: resposta.status }
  } catch (erro) {
    if (erro instanceof DOMException && erro.name === 'AbortError') throw erro

    return { tipo: 'inacessivel' }
  }
}
