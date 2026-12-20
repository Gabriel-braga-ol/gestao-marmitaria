import { NavLink, Outlet } from 'react-router'
import { useSessao } from '../autenticacao/sessaoContexto'

const NOME_PERFIL = { Admin: 'Administrador', Funcionario: 'Funcionário' } as const

/** Cabeçalho comum às telas com sessão: navegação, usuário e saída. */
export function LayoutAutenticado() {
  const { estado, sair } = useSessao()

  if (estado.situacao !== 'autenticada') return null

  const { email, perfil } = estado.sessao

  return (
    <>
      <header className="cabecalho">
        <strong>Gestão Marmitaria</strong>
        <nav aria-label="Principal">
          <NavLink to="/" end>
            Início
          </NavLink>
          <NavLink to="/pedidos">Pedidos</NavLink>
          <NavLink to="/cardapio">Cardápio</NavLink>
          <NavLink to="/clientes">Clientes</NavLink>
          <NavLink to="/produtos">Produtos</NavLink>
          {perfil === 'Admin' && <NavLink to="/relatorios/financeiro">Relatório</NavLink>}
        </nav>
        <span className="usuario">
          {email} ({NOME_PERFIL[perfil] ?? perfil})
        </span>
        <button type="button" onClick={() => void sair()}>
          Sair
        </button>
      </header>
      <Outlet />
    </>
  )
}
