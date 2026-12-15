import { useEffect, useState } from 'react'
import { requisitar } from '../../compartilhado/http'
import { useSessao } from '../autenticacao/sessaoContexto'

const NOME_PERFIL = { Admin: 'Administrador', Funcionario: 'Funcionário' } as const

export function InicioPage() {
  const { estado, sair } = useSessao()
  const token = estado.situacao === 'autenticada' ? estado.sessao.token : null
  const [statusApi, setStatusApi] = useState('Verificando a API...')

  useEffect(() => {
    if (token === null) return

    const controle = new AbortController()

    // Chamada autenticada simples: confirma que o token da sessão é aceito.
    requisitar('/api/status', { token, sinal: controle.signal })
      .then(() => setStatusApi('API online e token aceito.'))
      .catch((erro: unknown) => {
        if (controle.signal.aborted) return
        setStatusApi(erro instanceof Error ? erro.message : 'Falha ao consultar a API.')
      })

    return () => controle.abort()
  }, [token])

  if (estado.situacao !== 'autenticada') return null

  const { email, perfil } = estado.sessao

  return (
    <main>
      <h1>Gestão Marmitaria</h1>
      <p>
        Conectado como <strong>{email}</strong> ({NOME_PERFIL[perfil] ?? perfil}).
      </p>
      <p role="status">{statusApi}</p>
      <button type="button" onClick={() => void sair()}>
        Sair
      </button>
    </main>
  )
}
