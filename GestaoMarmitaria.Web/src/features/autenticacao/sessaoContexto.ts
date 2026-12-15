import { createContext, useContext } from 'react'
import type { Perfil } from './api'

export interface SessaoAtiva {
  token: string
  expiraEm: string
  email: string
  perfil: Perfil
}

export type EstadoSessao =
  | { situacao: 'carregando' }
  | { situacao: 'anonima'; aviso: string | null }
  | { situacao: 'autenticada'; sessao: SessaoAtiva }

export interface ValorSessao {
  estado: EstadoSessao
  entrar: (email: string, senha: string) => Promise<void>
  sair: () => Promise<void>
}

export const SessaoContexto = createContext<ValorSessao | null>(null)

export function useSessao(): ValorSessao {
  const valor = useContext(SessaoContexto)

  if (valor === null) {
    throw new Error('useSessao precisa estar dentro de <SessaoProvider>.')
  }

  return valor
}
