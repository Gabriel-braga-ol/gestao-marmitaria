import { createContext, useContext } from 'react'
import type { Perfil } from './api'
import type { RequisitarAutenticado } from './requisicaoAutenticada'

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
  /** Chama a API com o token da sessão, renovando-a num `401`. */
  requisitarAutenticado: RequisitarAutenticado
}

export const SessaoContexto = createContext<ValorSessao | null>(null)

export function useSessao(): ValorSessao {
  const valor = useContext(SessaoContexto)

  if (valor === null) {
    throw new Error('useSessao precisa estar dentro de <SessaoProvider>.')
  }

  return valor
}
