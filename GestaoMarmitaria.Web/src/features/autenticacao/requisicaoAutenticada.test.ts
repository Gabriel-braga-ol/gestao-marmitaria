import { describe, expect, it, vi } from 'vitest'
import { ErroApi, type OpcoesRequisicao } from '../../compartilhado/http'
import type { TokenResposta } from './api'
import {
  calcularAtrasoRenovacao,
  criarRequisicaoAutenticada,
  type Requisitar,
} from './requisicaoAutenticada'

const erro401 = () => new ErroApi({ tipo: 'naoAutenticado', status: 401 }, 'sessão expirada')

function sessaoNova(token: string): TokenResposta {
  return {
    token,
    expiraEm: '2026-12-15T12:15:00Z',
    refreshToken: `refresh-de-${token}`,
    refreshExpiraEm: '2026-12-22T12:00:00Z',
    email: 'admin@marmitaria.com',
    perfil: 'Admin',
  }
}

/**
 * API simulada que só aceita os tokens informados e registra o token de cada
 * chamada. A sessão começa com `token-antigo`.
 */
function montarCenario(opcoes: {
  tokensAceitos: string[]
  renovarSessao?: () => Promise<TokenResposta | null>
}) {
  let tokenAtual: string | null = 'token-antigo'
  const tokensEnviados: (string | null | undefined)[] = []

  const requisitar = vi.fn(async (_caminho: string, opcoesRequisicao?: OpcoesRequisicao) => {
    tokensEnviados.push(opcoesRequisicao?.token)
    await Promise.resolve()

    if (!opcoes.tokensAceitos.includes(opcoesRequisicao?.token ?? '')) throw erro401()

    return { ok: true }
  })

  const renovarSessao = vi.fn(opcoes.renovarSessao ?? (async () => sessaoNova('token-novo')))
  const aoRenovar = vi.fn((sessao: TokenResposta) => {
    tokenAtual = sessao.token
  })
  const aoEncerrar = vi.fn(() => {
    tokenAtual = null
  })

  const requisitarAutenticado = criarRequisicaoAutenticada({
    requisitar: requisitar as unknown as Requisitar,
    renovarSessao,
    lerToken: () => tokenAtual,
    aoRenovar,
    aoEncerrar,
  })

  return {
    requisitarAutenticado,
    requisitar,
    renovarSessao,
    aoRenovar,
    aoEncerrar,
    tokensEnviados,
    trocarToken: (token: string | null) => {
      tokenAtual = token
    },
  }
}

describe('criarRequisicaoAutenticada', () => {
  it('envia o token da sessão e não renova quando a chamada dá certo', async () => {
    const cenario = montarCenario({ tokensAceitos: ['token-antigo'] })

    await expect(cenario.requisitarAutenticado('/api/status')).resolves.toEqual({ ok: true })

    expect(cenario.tokensEnviados).toEqual(['token-antigo'])
    expect(cenario.renovarSessao).not.toHaveBeenCalled()
  })

  it('repassa as opções da chamada junto com o token', async () => {
    const cenario = montarCenario({ tokensAceitos: ['token-antigo'] })
    const controle = new AbortController()

    await cenario.requisitarAutenticado('/api/pedidos', {
      metodo: 'POST',
      corpo: { clienteId: 1 },
      sinal: controle.signal,
    })

    expect(cenario.requisitar).toHaveBeenCalledWith('/api/pedidos', {
      metodo: 'POST',
      corpo: { clienteId: 1 },
      sinal: controle.signal,
      token: 'token-antigo',
    })
  })

  it('renova no 401 e repete a chamada uma vez com o token novo', async () => {
    const cenario = montarCenario({ tokensAceitos: ['token-novo'] })

    await expect(cenario.requisitarAutenticado('/api/status')).resolves.toEqual({ ok: true })

    expect(cenario.tokensEnviados).toEqual(['token-antigo', 'token-novo'])
    expect(cenario.renovarSessao).toHaveBeenCalledTimes(1)
    expect(cenario.aoRenovar).toHaveBeenCalledWith(sessaoNova('token-novo'))
    expect(cenario.aoEncerrar).not.toHaveBeenCalled()
  })

  it('para depois da repetição quando o token novo também recebe 401', async () => {
    const cenario = montarCenario({ tokensAceitos: [] })

    await expect(cenario.requisitarAutenticado('/api/status')).rejects.toMatchObject({
      detalhe: { tipo: 'naoAutenticado' },
    })

    expect(cenario.tokensEnviados).toEqual(['token-antigo', 'token-novo'])
    expect(cenario.renovarSessao).toHaveBeenCalledTimes(1)
  })

  it('encerra a sessão e relança o 401 quando não há sessão a renovar', async () => {
    const cenario = montarCenario({ tokensAceitos: [], renovarSessao: async () => null })

    await expect(cenario.requisitarAutenticado('/api/status')).rejects.toMatchObject({
      detalhe: { tipo: 'naoAutenticado' },
    })

    expect(cenario.tokensEnviados).toEqual(['token-antigo'])
    expect(cenario.aoEncerrar).toHaveBeenCalledTimes(1)
    expect(cenario.aoRenovar).not.toHaveBeenCalled()
  })

  it('mantém a sessão e propaga a falha transitória da renovação', async () => {
    const semConexao = new ErroApi({ tipo: 'semConexao' }, 'Não foi possível conectar à API.')
    const cenario = montarCenario({
      tokensAceitos: [],
      renovarSessao: async () => {
        throw semConexao
      },
    })

    await expect(cenario.requisitarAutenticado('/api/status')).rejects.toBe(semConexao)

    expect(cenario.aoEncerrar).not.toHaveBeenCalled()
    expect(cenario.aoRenovar).not.toHaveBeenCalled()
  })

  it('repete com o token atual, sem renovar, se outra chamada já o trocou', async () => {
    const cenario = montarCenario({ tokensAceitos: ['token-de-outra-chamada'] })

    // O 401 chega depois que outra chamada já renovou a sessão.
    cenario.requisitar.mockImplementationOnce(async (_caminho, opcoesRequisicao) => {
      cenario.tokensEnviados.push(opcoesRequisicao?.token)
      cenario.trocarToken('token-de-outra-chamada')
      throw erro401()
    })

    await expect(cenario.requisitarAutenticado('/api/status')).resolves.toEqual({ ok: true })

    expect(cenario.tokensEnviados).toEqual(['token-antigo', 'token-de-outra-chamada'])
    expect(cenario.renovarSessao).not.toHaveBeenCalled()
  })

  it('não renova erros que não são 401', async () => {
    const cenario = montarCenario({ tokensAceitos: [] })
    const proibido = new ErroApi({ tipo: 'semPermissao', status: 403 }, 'sem permissão')
    cenario.requisitar.mockRejectedValueOnce(proibido)

    await expect(cenario.requisitarAutenticado('/api/usuarios')).rejects.toBe(proibido)

    expect(cenario.renovarSessao).not.toHaveBeenCalled()
  })

  it('não chama a API sem sessão ativa', async () => {
    const cenario = montarCenario({ tokensAceitos: [] })
    cenario.trocarToken(null)

    await expect(cenario.requisitarAutenticado('/api/status')).rejects.toMatchObject({
      detalhe: { tipo: 'naoAutenticado' },
    })

    expect(cenario.requisitar).not.toHaveBeenCalled()
    expect(cenario.renovarSessao).not.toHaveBeenCalled()
  })
})

describe('calcularAtrasoRenovacao', () => {
  const agora = new Date('2026-12-15T12:00:00Z')

  it('renova um minuto antes do exp', () => {
    expect(calcularAtrasoRenovacao('2026-12-15T12:15:00Z', agora)).toBe(14 * 60_000)
  })

  it('usa o piso de um minuto quando o token parece estar no fim ou vencido', () => {
    expect(calcularAtrasoRenovacao('2026-12-15T12:01:30Z', agora)).toBe(60_000)
    expect(calcularAtrasoRenovacao('2026-12-15T11:00:00Z', agora)).toBe(60_000)
  })

  it('limita o atraso ao máximo aceito pelo setTimeout', () => {
    expect(calcularAtrasoRenovacao('2027-12-15T12:00:00Z', agora)).toBe(2_147_483_647)
  })

  it('devolve null para data ilegível', () => {
    expect(calcularAtrasoRenovacao('amanhã', agora)).toBeNull()
  })
})
