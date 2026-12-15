import { Navigate, Outlet, useLocation } from 'react-router'
import { useSessao } from './sessaoContexto'

/** Só renderiza as rotas filhas com sessão ativa; sem ela, manda para o login. */
export function RotaProtegida() {
  const { estado } = useSessao()
  const localizacao = useLocation()

  if (estado.situacao === 'carregando') {
    return <p role="status">Carregando sessão...</p>
  }

  if (estado.situacao === 'anonima') {
    // Guarda o destino para voltar a ele depois do login.
    return <Navigate to="/login" replace state={{ destino: localizacao.pathname }} />
  }

  return <Outlet />
}
