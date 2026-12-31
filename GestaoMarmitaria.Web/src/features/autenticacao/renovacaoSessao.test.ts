import { describe, expect, it, vi } from 'vitest'
import { ErroApi } from '../../compartilhado/http'
import type { TokenResposta } from './api'
import { criarArmazenamentoSessao, type Armazenamento } from './armazenamentoSessao'
import { criarRenovadorSessao, type ExecutarComTrava } from './renovacaoSessao'

const AGORA = new Date('2026-12-15T12:00:00Z')

function criarArmazenamentoEmMemoria(): Armazenamento & { itens: Map<string, string> } {
  const itens = new Map<string, string>()

  return {
    itens,
    getItem: (chave) => itens.get(chave) ?? null,
    setItem: (chave, valor) => void itens.set(chave, valor),
    removeItem: (chave) => void itens.delete(chave),
  }
}

function respostaDaApi(refreshToken: string): TokenResposta {
  return {
    token: `access-de-${refreshToken}`,
    expiraEm: '2026-12-15T12:15:00Z',
    refreshToken,
    refreshExpiraEm: '2026-12-22T12:00:00Z',
    email: 'admin@marmitaria.com',
    perfil: 'Admin',
  }
}

/** Trava em memória com a mesma semântica da Web Locks: uma ação por vez. */
function criarTravaEmMemoria(): ExecutarComTrava {
  let fila: Promise<unknown> = Promise.resolve()

  return <T,>(_nome: string, acao: () => Promise<T>) => {
    const resultado = fila.then(acao)
    fila = resultado.catch(() => {})
    return resultado
  }
}

const semTrava: ExecutarComTrava = (_nome, acao) => acao()

/**
 * API simulada que, como o backend, rotaciona o refresh a cada uso e acusa
 * reuso (401) se o mesmo token for apresentado duas vezes.
 */
function criarApiQueRotaciona(refreshInicial: string) {
  let refreshValido = refreshInicial
  let geracao = 0
  const tokensUsados: string[] = []

  const renovarNaApi = vi.fn(async (refreshToken: string) => {
    tokensUsados.push(refreshToken)
    await Promise.resolve()

    if (refreshToken !== refreshValido) {
      throw new ErroApi({ tipo: 'naoAutenticado', status: 401 }, 'reuso')
    }

    geracao += 1
    refreshValido = `refresh-${geracao}`
    return respostaDaApi(refreshValido)
  })

  return { renovarNaApi, tokensUsados }
}

function guardar(armazenamento: Armazenamento, refreshToken: string, refreshExpiraEm = '2026-12-22T12:00:00Z') {
  criarArmazenamentoSessao(armazenamento).gravar({ refreshToken, refreshExpiraEm })
}

describe('criarRenovadorSessao', () => {
  it('devolve null sem chamar a API quando não há refresh guardado', async () => {
    const renovarNaApi = vi.fn()
    const renovar = criarRenovadorSessao({
      renovarNaApi,
      armazenamento: criarArmazenamentoSessao(criarArmazenamentoEmMemoria()),
      executarComTrava: semTrava,
      agora: () => AGORA,
    })

    await expect(renovar()).resolves.toBeNull()
    expect(renovarNaApi).not.toHaveBeenCalled()
  })

  it('troca o refresh guardado pelo novo e devolve a sessão', async () => {
    const memoria = criarArmazenamentoEmMemoria()
    guardar(memoria, 'refresh-0')
    const { renovarNaApi } = criarApiQueRotaciona('refresh-0')
    const armazenamento = criarArmazenamentoSessao(memoria)

    const renovar = criarRenovadorSessao({ renovarNaApi, armazenamento, executarComTrava: semTrava, agora: () => AGORA })

    const sessao = await renovar()

    expect(sessao?.token).toBe('access-de-refresh-1')
    expect(armazenamento.ler()).toEqual({
      refreshToken: 'refresh-1',
      refreshExpiraEm: '2026-12-22T12:00:00Z',
    })
  })

  it('faz uma única chamada à API quando a renovação é pedida várias vezes ao mesmo tempo', async () => {
    const memoria = criarArmazenamentoEmMemoria()
    guardar(memoria, 'refresh-0')
    const { renovarNaApi } = criarApiQueRotaciona('refresh-0')

    const renovar = criarRenovadorSessao({
      renovarNaApi,
      armazenamento: criarArmazenamentoSessao(memoria),
      executarComTrava: semTrava,
      agora: () => AGORA,
    })

    // O StrictMode monta o efeito de inicialização duas vezes.
    const [primeira, segunda] = await Promise.all([renovar(), renovar()])

    expect(renovarNaApi).toHaveBeenCalledTimes(1)
    expect(primeira).toBe(segunda)
    expect(primeira?.token).toBe('access-de-refresh-1')
  })

  it('volta a chamar a API numa renovação posterior, com o refresh novo', async () => {
    const memoria = criarArmazenamentoEmMemoria()
    guardar(memoria, 'refresh-0')
    const { renovarNaApi, tokensUsados } = criarApiQueRotaciona('refresh-0')

    const renovar = criarRenovadorSessao({
      renovarNaApi,
      armazenamento: criarArmazenamentoSessao(memoria),
      executarComTrava: semTrava,
      agora: () => AGORA,
    })

    await renovar()
    await renovar()

    expect(tokensUsados).toEqual(['refresh-0', 'refresh-1'])
  })

  it('não reusa o refresh quando duas abas renovam ao mesmo tempo', async () => {
    const memoriaCompartilhada = criarArmazenamentoEmMemoria()
    guardar(memoriaCompartilhada, 'refresh-0')
    const { renovarNaApi, tokensUsados } = criarApiQueRotaciona('refresh-0')
    const travaEntreAbas = criarTravaEmMemoria()

    // Cada aba tem o próprio renovador (e o próprio single-flight), mas as duas
    // compartilham o localStorage e a trava do navegador.
    const abaA = criarRenovadorSessao({
      renovarNaApi,
      armazenamento: criarArmazenamentoSessao(memoriaCompartilhada),
      executarComTrava: travaEntreAbas,
      agora: () => AGORA,
    })
    const abaB = criarRenovadorSessao({
      renovarNaApi,
      armazenamento: criarArmazenamentoSessao(memoriaCompartilhada),
      executarComTrava: travaEntreAbas,
      agora: () => AGORA,
    })

    const [sessaoA, sessaoB] = await Promise.all([abaA(), abaB()])

    expect(tokensUsados).toEqual(['refresh-0', 'refresh-1'])
    expect(sessaoA?.token).toBe('access-de-refresh-1')
    expect(sessaoB?.token).toBe('access-de-refresh-2')
  })

  it('sem trava entre abas, o mesmo refresh seria usado duas vezes (o reuso que a trava evita)', async () => {
    const memoriaCompartilhada = criarArmazenamentoEmMemoria()
    guardar(memoriaCompartilhada, 'refresh-0')
    const { renovarNaApi, tokensUsados } = criarApiQueRotaciona('refresh-0')

    const abaA = criarRenovadorSessao({
      renovarNaApi,
      armazenamento: criarArmazenamentoSessao(memoriaCompartilhada),
      executarComTrava: semTrava,
      agora: () => AGORA,
    })
    const abaB = criarRenovadorSessao({
      renovarNaApi,
      armazenamento: criarArmazenamentoSessao(memoriaCompartilhada),
      executarComTrava: semTrava,
      agora: () => AGORA,
    })

    await Promise.all([abaA(), abaB()])

    expect(tokensUsados).toEqual(['refresh-0', 'refresh-0'])
  })

  it('apaga o refresh e devolve null quando a API responde 401', async () => {
    const memoria = criarArmazenamentoEmMemoria()
    guardar(memoria, 'refresh-revogado')
    const armazenamento = criarArmazenamentoSessao(memoria)
    const renovarNaApi = vi.fn(async () => {
      throw new ErroApi({ tipo: 'naoAutenticado', status: 401 }, 'inválido')
    })

    const renovar = criarRenovadorSessao({ renovarNaApi, armazenamento, executarComTrava: semTrava, agora: () => AGORA })

    await expect(renovar()).resolves.toBeNull()
    expect(armazenamento.ler()).toBeNull()
  })

  it('mantém o refresh e repassa o erro em falhas transitórias', async () => {
    const memoria = criarArmazenamentoEmMemoria()
    guardar(memoria, 'refresh-0')
    const armazenamento = criarArmazenamentoSessao(memoria)
    const renovarNaApi = vi.fn(async () => {
      throw new ErroApi({ tipo: 'semConexao' }, 'Não foi possível conectar à API.')
    })

    const renovar = criarRenovadorSessao({ renovarNaApi, armazenamento, executarComTrava: semTrava, agora: () => AGORA })

    await expect(renovar()).rejects.toBeInstanceOf(ErroApi)
    expect(armazenamento.ler()?.refreshToken).toBe('refresh-0')
  })

  it('descarta sem chamar a API o refresh já expirado', async () => {
    const memoria = criarArmazenamentoEmMemoria()
    guardar(memoria, 'refresh-0', '2026-12-15T11:59:59Z')
    const armazenamento = criarArmazenamentoSessao(memoria)
    const renovarNaApi = vi.fn()

    const renovar = criarRenovadorSessao({
      renovarNaApi,
      armazenamento,
      executarComTrava: semTrava,
      agora: () => AGORA,
    })

    await expect(renovar()).resolves.toBeNull()
    expect(renovarNaApi).not.toHaveBeenCalled()
    expect(armazenamento.ler()).toBeNull()
  })
})

describe('criarArmazenamentoSessao', () => {
  it('guarda só o refresh, nunca o access token', () => {
    const memoria = criarArmazenamentoEmMemoria()

    criarArmazenamentoSessao(memoria).gravar(respostaDaApi('refresh-1'))

    const guardado = [...memoria.itens.values()].join()
    expect(guardado).toContain('refresh-1')
    expect(guardado).not.toContain('access-de-refresh-1')
  })

  it.each(['não é json', '{"refreshToken":""}', '{"outro":1}'])(
    'trata conteúdo inválido (%s) como ausência de sessão e o remove',
    (conteudo) => {
      const memoria = criarArmazenamentoEmMemoria()
      memoria.setItem('gestaoMarmitaria.sessao', conteudo)

      expect(criarArmazenamentoSessao(memoria).ler()).toBeNull()
      expect(memoria.itens.size).toBe(0)
    },
  )
})
