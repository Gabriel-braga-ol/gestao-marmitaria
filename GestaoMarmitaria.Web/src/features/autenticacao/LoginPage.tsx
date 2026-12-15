import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { descreverErroLogin, type ErroLogin } from './erroLogin'
import { useSessao } from './sessaoContexto'

const SEM_ERRO: ErroLogin = { geral: null, email: null, senha: null }

function lerDestino(estado: unknown): string {
  if (typeof estado === 'object' && estado !== null && 'destino' in estado) {
    const { destino } = estado as { destino: unknown }

    // Só caminhos internos: um destino externo viraria redirecionamento aberto.
    if (typeof destino === 'string' && destino.startsWith('/') && !destino.startsWith('//')) {
      return destino
    }
  }

  return '/'
}

export function LoginPage() {
  const { estado, entrar } = useSessao()
  const navegar = useNavigate()
  const destino = lerDestino(useLocation().state)

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<ErroLogin>(SEM_ERRO)
  const [enviando, setEnviando] = useState(false)

  if (estado.situacao === 'carregando') {
    return <p role="status">Carregando sessão...</p>
  }

  if (estado.situacao === 'autenticada') {
    return <Navigate to={destino} replace />
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setEnviando(true)
    setErro(SEM_ERRO)

    try {
      await entrar(email, senha)
      navegar(destino, { replace: true })
    } catch (falha) {
      setErro(descreverErroLogin(falha))
    } finally {
      setEnviando(false)
    }
  }

  // Sessão que não pôde ser restaurada ou que expirou durante o uso.
  const aviso = estado.aviso

  return (
    <main>
      <h1>Gestão Marmitaria</h1>
      <h2>Entrar</h2>

      {aviso && <p role="status">{aviso}</p>}

      {/* noValidate: as regras de e-mail e senha são as da API, mostradas por campo. */}
      <form onSubmit={enviar} noValidate>
        <div className="campo">
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(evento) => setEmail(evento.target.value)}
            aria-invalid={erro.email !== null}
            aria-describedby={erro.email ? 'erro-email' : undefined}
          />
          {erro.email && <small id="erro-email" className="erro">{erro.email}</small>}
        </div>

        <div className="campo">
          <label htmlFor="senha">Senha</label>
          <input
            id="senha"
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(evento) => setSenha(evento.target.value)}
            aria-invalid={erro.senha !== null}
            aria-describedby={erro.senha ? 'erro-senha' : undefined}
          />
          {erro.senha && <small id="erro-senha" className="erro">{erro.senha}</small>}
        </div>

        {erro.geral && <p role="alert" className="erro">{erro.geral}</p>}

        <button type="submit" disabled={enviando}>
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </main>
  )
}
