import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { requisitar } from '../../compartilhado/http'
import { entrarNaApi, sairNaApi, type TokenResposta } from './api'
import { calcularAtrasoRenovacao, criarRequisicaoAutenticada } from './requisicaoAutenticada'
import { SessaoContexto, type EstadoSessao, type SessaoAtiva } from './sessaoContexto'
import { armazenamentoSessao, renovarSessao, tokenEmMemoria } from './sessaoNavegador'

const AVISO_SESSAO_EXPIRADA = 'Sua sessão expirou. Faça login novamente.'

function paraSessaoAtiva(resposta: TokenResposta): SessaoAtiva {
  return {
    token: resposta.token,
    expiraEm: resposta.expiraEm,
    email: resposta.email,
    perfil: resposta.perfil,
  }
}

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoSessao>({ situacao: 'carregando' })

  const abrirSessao = useCallback((resposta: TokenResposta) => {
    tokenEmMemoria.gravar(resposta.token)
    setEstado({ situacao: 'autenticada', sessao: paraSessaoAtiva(resposta) })
  }, [])

  const encerrarSessao = useCallback((aviso: string | null) => {
    tokenEmMemoria.gravar(null)
    setEstado({ situacao: 'anonima', aviso })
  }, [])

  // Renovações que terminam depois de um logout não podem reabrir a sessão.
  const aplicarRenovacao = useCallback(
    (resposta: TokenResposta) => {
      if (tokenEmMemoria.ler() !== null) abrirSessao(resposta)
    },
    [abrirSessao],
  )

  const encerrarPorExpiracao = useCallback(() => {
    if (tokenEmMemoria.ler() !== null) encerrarSessao(AVISO_SESSAO_EXPIRADA)
  }, [encerrarSessao])

  useEffect(() => {
    let ativo = true

    renovarSessao()
      .then((resposta) => {
        if (!ativo) return

        if (resposta === null) encerrarSessao(null)
        else abrirSessao(resposta)
      })
      .catch((erro: unknown) => {
        if (!ativo) return

        // Falha transitória (rede, 409): o refresh continua guardado para a
        // próxima tentativa, mas a tela segue para o login com um aviso.
        const motivo = erro instanceof Error ? erro.message : 'erro desconhecido'
        encerrarSessao(`Não foi possível restaurar a sessão: ${motivo}`)
      })

    return () => {
      ativo = false
    }
  }, [abrirSessao, encerrarSessao])

  const expiraEm = estado.situacao === 'autenticada' ? estado.sessao.expiraEm : null

  useEffect(() => {
    if (expiraEm === null) return

    const atraso = calcularAtrasoRenovacao(expiraEm, new Date())
    if (atraso === null) return

    const temporizador = window.setTimeout(() => {
      renovarSessao()
        .then((resposta) => {
          if (resposta === null) encerrarPorExpiracao()
          else aplicarRenovacao(resposta)
        })
        .catch(() => {
          // Falha transitória: a sessão segue, e o 401 da próxima chamada tenta de novo.
        })
    }, atraso)

    return () => window.clearTimeout(temporizador)
  }, [expiraEm, aplicarRenovacao, encerrarPorExpiracao])

  const requisitarAutenticado = useMemo(
    () =>
      criarRequisicaoAutenticada({
        requisitar,
        renovarSessao,
        lerToken: tokenEmMemoria.ler,
        aoRenovar: aplicarRenovacao,
        aoEncerrar: encerrarPorExpiracao,
      }),
    [aplicarRenovacao, encerrarPorExpiracao],
  )

  const entrar = useCallback(
    async (email: string, senha: string) => {
      const resposta = await entrarNaApi(email, senha)

      armazenamentoSessao.gravar(resposta)
      abrirSessao(resposta)
    },
    [abrirSessao],
  )

  const sair = useCallback(async () => {
    const tokenAtual = tokenEmMemoria.ler()

    armazenamentoSessao.limpar()
    encerrarSessao(null)

    if (tokenAtual === null) return

    // A sessão local já foi encerrada; se a API falhar, o access token expira
    // sozinho, e o refresh deixa de ser usado por este navegador.
    await sairNaApi(tokenAtual).catch(() => {})
  }, [encerrarSessao])

  const valor = useMemo(
    () => ({ estado, entrar, sair, requisitarAutenticado }),
    [estado, entrar, sair, requisitarAutenticado],
  )

  return <SessaoContexto.Provider value={valor}>{children}</SessaoContexto.Provider>
}
