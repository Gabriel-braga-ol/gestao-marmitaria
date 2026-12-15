import { URL_API } from './config'

export type DetalheErroApi =
  | { tipo: 'validacao'; status: 400; errosPorCampo: Record<string, string[]> }
  | { tipo: 'regraDeNegocio'; status: 400 }
  | { tipo: 'naoAutenticado'; status: 401 }
  | { tipo: 'semPermissao'; status: 403 }
  | { tipo: 'naoEncontrado'; status: 404 }
  | { tipo: 'conflito'; status: 409 }
  | { tipo: 'limiteExcedido'; status: 429; tentarNovamenteEmSegundos: number | null }
  | { tipo: 'inesperado'; status: number }
  | { tipo: 'semConexao' }

/** Erro de uma chamada à API; `message` já vem pronta para mostrar ao usuário. */
export class ErroApi extends Error {
  readonly detalhe: DetalheErroApi

  constructor(detalhe: DetalheErroApi, mensagem: string) {
    super(mensagem)
    this.name = 'ErroApi'
    this.detalhe = detalhe
  }
}

export type MetodoHttp = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type ValorConsulta = string | number | boolean | null | undefined

export interface OpcoesRequisicao {
  metodo?: MetodoHttp
  corpo?: unknown
  token?: string | null
  consulta?: Record<string, ValorConsulta>
  sinal?: AbortSignal
}

/**
 * Chama a API e devolve o corpo JSON (ou `undefined` em respostas sem corpo,
 * como o 204). Qualquer status de erro vira `ErroApi`; um cancelamento via
 * `sinal` é repassado como está, para quem cancelou poder ignorá-lo.
 */
export async function requisitar<T>(
  caminho: string,
  opcoes: OpcoesRequisicao = {},
): Promise<T> {
  let resposta: Response

  try {
    resposta = await fetch(montarUrl(caminho, opcoes.consulta), {
      method: opcoes.metodo ?? 'GET',
      headers: montarCabecalhos(opcoes),
      body: opcoes.corpo === undefined ? undefined : JSON.stringify(opcoes.corpo),
      signal: opcoes.sinal,
    })
  } catch (erro) {
    if (foiCancelado(erro)) throw erro

    // O fetch não diferencia API fora do ar de bloqueio de CORS: os dois chegam aqui.
    throw new ErroApi({ tipo: 'semConexao' }, 'Não foi possível conectar à API.')
  }

  const corpo = await lerCorpo(resposta)

  if (!resposta.ok) {
    throw interpretarErro(resposta.status, corpo, resposta.headers.get('Retry-After'))
  }

  return corpo as T
}

export function interpretarErro(
  status: number,
  corpo: unknown,
  retryAfter: string | null,
  agora: Date = new Date(),
): ErroApi {
  const mensagemServidor = lerMensagem(corpo)

  switch (status) {
    case 400: {
      const errors = lerErrosDeValidacao(corpo)

      // O 400 automático das Data Annotations traz `errors`; os manuais, `mensagem`.
      if (errors !== null) {
        return new ErroApi(
          { tipo: 'validacao', status, errosPorCampo: normalizarErrosPorCampo(errors) },
          'Verifique os dados informados.',
        )
      }

      return new ErroApi(
        { tipo: 'regraDeNegocio', status },
        mensagemServidor ?? 'A requisição foi recusada pela API.',
      )
    }
    case 401:
      return new ErroApi(
        { tipo: 'naoAutenticado', status },
        'Sua sessão expirou ou não foi iniciada. Faça login novamente.',
      )
    case 403:
      return new ErroApi(
        { tipo: 'semPermissao', status },
        'Você não tem permissão para realizar esta ação.',
      )
    case 404:
      return new ErroApi({ tipo: 'naoEncontrado', status }, 'Registro não encontrado.')
    case 409:
      return new ErroApi(
        { tipo: 'conflito', status },
        mensagemServidor ?? 'A operação conflita com o estado atual dos dados.',
      )
    case 429:
      return new ErroApi(
        {
          tipo: 'limiteExcedido',
          status,
          tentarNovamenteEmSegundos: lerRetryAfter(retryAfter, agora),
        },
        mensagemServidor ?? 'Muitas tentativas. Aguarde e tente novamente.',
      )
    default:
      return new ErroApi(
        { tipo: 'inesperado', status },
        `Erro inesperado na API (status ${status}).`,
      )
  }
}

/**
 * O ASP.NET devolve as chaves com o nome da propriedade C# (`Email`,
 * `Itens[0].ProdutoId`) ou com o caminho do JSON (`$.email`). Aqui elas viram
 * o nome do campo no formulário (`email`, `itens[0].produtoId`).
 */
export function normalizarCampo(chave: string): string {
  return chave
    .replace(/^\$\.?/, '')
    .split('.')
    .map((segmento) => segmento.charAt(0).toLowerCase() + segmento.slice(1))
    .join('.')
}

/** `Retry-After` pode vir em segundos ou como data HTTP; devolve segundos. */
export function lerRetryAfter(valor: string | null, agora: Date = new Date()): number | null {
  if (valor === null || valor.trim() === '') return null

  if (/^\d+$/.test(valor.trim())) return Number(valor.trim())

  const data = Date.parse(valor)
  if (Number.isNaN(data)) return null

  return Math.max(0, Math.ceil((data - agora.getTime()) / 1000))
}

function montarUrl(caminho: string, consulta?: Record<string, ValorConsulta>): string {
  const parametros = new URLSearchParams()

  // Omitir null/undefined mantém o contrato da API: filtro ausente não filtra.
  for (const [nome, valor] of Object.entries(consulta ?? {})) {
    if (valor !== null && valor !== undefined) parametros.append(nome, String(valor))
  }

  const query = parametros.toString()

  return `${URL_API}${caminho}${query ? `?${query}` : ''}`
}

function montarCabecalhos(opcoes: OpcoesRequisicao): Headers {
  const cabecalhos = new Headers({ Accept: 'application/json' })

  if (opcoes.corpo !== undefined) cabecalhos.set('Content-Type', 'application/json')
  if (opcoes.token) cabecalhos.set('Authorization', `Bearer ${opcoes.token}`)

  return cabecalhos
}

async function lerCorpo(resposta: Response): Promise<unknown> {
  const texto = await resposta.text()

  if (texto === '') return undefined

  try {
    return JSON.parse(texto)
  } catch {
    return texto
  }
}

function lerMensagem(corpo: unknown): string | null {
  if (typeof corpo === 'object' && corpo !== null && 'mensagem' in corpo) {
    const { mensagem } = corpo as { mensagem: unknown }
    if (typeof mensagem === 'string' && mensagem.trim() !== '') return mensagem
  }

  return null
}

function lerErrosDeValidacao(corpo: unknown): Record<string, unknown> | null {
  if (typeof corpo === 'object' && corpo !== null && 'errors' in corpo) {
    const { errors } = corpo as { errors: unknown }
    if (typeof errors === 'object' && errors !== null) return errors as Record<string, unknown>
  }

  return null
}

function normalizarErrosPorCampo(errors: Record<string, unknown>): Record<string, string[]> {
  const errosPorCampo: Record<string, string[]> = {}

  for (const [chave, mensagens] of Object.entries(errors)) {
    if (!Array.isArray(mensagens)) continue

    const campo = normalizarCampo(chave)
    const textos = mensagens.filter((mensagem): mensagem is string => typeof mensagem === 'string')

    // `Email` e `$.email` caem no mesmo campo: as mensagens se somam.
    errosPorCampo[campo] = [...(errosPorCampo[campo] ?? []), ...textos]
  }

  return errosPorCampo
}

function foiCancelado(erro: unknown): boolean {
  return erro instanceof DOMException && erro.name === 'AbortError'
}
