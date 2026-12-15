import { useEffect, useState } from 'react'
import { URL_API } from './compartilhado/config'
import { verificarConexaoApi, type SituacaoConexao } from './compartilhado/conexaoApi'

function descreverSituacao(situacao: SituacaoConexao | null): string {
  if (situacao === null) return 'Verificando a conexão com a API...'

  switch (situacao.tipo) {
    case 'online':
      return 'API online.'
    case 'exigeLogin':
      return 'API acessível e CORS liberado (401: é preciso fazer login).'
    case 'respostaInesperada':
      return `A API respondeu com status inesperado: ${situacao.status}.`
    case 'inacessivel':
      return 'Não foi possível acessar a API: ela está fora do ar ou o CORS recusou esta origem (veja o console, F12).'
  }
}

function App() {
  const [situacao, setSituacao] = useState<SituacaoConexao | null>(null)

  useEffect(() => {
    // O StrictMode monta o efeito duas vezes em desenvolvimento; o abort
    // descarta a primeira chamada para o estado não ser gravado em dobro.
    const controle = new AbortController()

    verificarConexaoApi(controle.signal)
      .then(setSituacao)
      .catch(() => {})

    return () => controle.abort()
  }, [])

  return (
    <main>
      <h1>Gestão Marmitaria</h1>
      <p>{descreverSituacao(situacao)}</p>
      <p>
        <small>API: {URL_API}</small>
      </p>
    </main>
  )
}

export default App
