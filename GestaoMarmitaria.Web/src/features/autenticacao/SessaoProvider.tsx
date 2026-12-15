import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { entrarNaApi, sairNaApi, type TokenResposta } from './api'
import { SessaoContexto, type EstadoSessao, type SessaoAtiva } from './sessaoContexto'
import { armazenamentoSessao, renovarSessao } from './sessaoNavegador'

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

  useEffect(() => {
    let ativo = true

    renovarSessao()
      .then((resposta) => {
        if (!ativo) return

        setEstado(
          resposta === null
            ? { situacao: 'anonima', aviso: null }
            : { situacao: 'autenticada', sessao: paraSessaoAtiva(resposta) },
        )
      })
      .catch((erro: unknown) => {
        if (!ativo) return

        // Falha transitória (rede, 409): o refresh continua guardado para a
        // próxima tentativa, mas a tela segue para o login com um aviso.
        const motivo = erro instanceof Error ? erro.message : 'erro desconhecido'
        setEstado({ situacao: 'anonima', aviso: `Não foi possível restaurar a sessão: ${motivo}` })
      })

    return () => {
      ativo = false
    }
  }, [])

  const entrar = useCallback(async (email: string, senha: string) => {
    const resposta = await entrarNaApi(email, senha)

    armazenamentoSessao.gravar(resposta)
    setEstado({ situacao: 'autenticada', sessao: paraSessaoAtiva(resposta) })
  }, [])

  const tokenAtual = estado.situacao === 'autenticada' ? estado.sessao.token : null

  const sair = useCallback(async () => {
    armazenamentoSessao.limpar()
    setEstado({ situacao: 'anonima', aviso: null })

    if (tokenAtual === null) return

    // A sessão local já foi encerrada; se a API falhar, o access token expira
    // sozinho, e o refresh deixa de ser usado por este navegador.
    await sairNaApi(tokenAtual).catch(() => {})
  }, [tokenAtual])

  const valor = useMemo(() => ({ estado, entrar, sair }), [estado, entrar, sair])

  return <SessaoContexto.Provider value={valor}>{children}</SessaoContexto.Provider>
}
