import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useSessao } from '../autenticacao/sessaoContexto'

export function InicioPage() {
  const { requisitarAutenticado } = useSessao()
  const [statusApi, setStatusApi] = useState('Verificando a API...')

  useEffect(() => {
    const controle = new AbortController()

    // Chamada autenticada simples: confirma que o token da sessão é aceito.
    requisitarAutenticado('/api/status', { sinal: controle.signal })
      .then(() => setStatusApi('API online e token aceito.'))
      .catch((erro: unknown) => {
        if (controle.signal.aborted) return
        setStatusApi(erro instanceof Error ? erro.message : 'Falha ao consultar a API.')
      })

    return () => controle.abort()
  }, [requisitarAutenticado])

  return (
    <main>
      <h1>Início</h1>
      <p role="status">{statusApi}</p>
      <p>
        <Link to="/pedidos">Ver pedidos</Link>
      </p>
    </main>
  )
}
