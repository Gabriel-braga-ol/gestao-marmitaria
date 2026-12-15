import { requisitar } from '../../compartilhado/http'

export type Perfil = 'Admin' | 'Funcionario'

/** Corpo de `TokenRespostaDto`, devolvido por login e renovação. */
export interface TokenResposta {
  token: string
  expiraEm: string
  refreshToken: string
  refreshExpiraEm: string
  email: string
  perfil: Perfil
}

export function entrarNaApi(email: string, senha: string): Promise<TokenResposta> {
  return requisitar<TokenResposta>('/api/autenticacao/login', {
    metodo: 'POST',
    corpo: { email, senha },
  })
}

export function renovarNaApi(refreshToken: string): Promise<TokenResposta> {
  return requisitar<TokenResposta>('/api/autenticacao/renovar', {
    metodo: 'POST',
    corpo: { refreshToken },
  })
}

/** Revoga todos os refresh tokens do usuário (em qualquer dispositivo). */
export function sairNaApi(token: string): Promise<void> {
  return requisitar<void>('/api/autenticacao/logout', { metodo: 'POST', token })
}
