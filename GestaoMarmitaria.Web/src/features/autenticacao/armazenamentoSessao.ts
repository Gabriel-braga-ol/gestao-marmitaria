const CHAVE = 'gestaoMarmitaria.sessao'

export interface RefreshGuardado {
  refreshToken: string
  refreshExpiraEm: string
}

/** Subconjunto do `Storage` usado aqui; permite testar sem navegador. */
export type Armazenamento = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/**
 * Só o refresh token vai para o `localStorage`, para a sessão sobreviver a um
 * recarregamento. O access token fica em memória: ele é o que dá acesso à API, e
 * guardá-lo aqui ampliaria o que um XSS consegue levar. O refresh exposto é
 * mitigado pela rotação e pela revogação da família quando há reuso.
 */
export function criarArmazenamentoSessao(armazenamento: Armazenamento) {
  return {
    ler(): RefreshGuardado | null {
      const texto = armazenamento.getItem(CHAVE)
      if (texto === null) return null

      try {
        const valor: unknown = JSON.parse(texto)

        if (ehRefreshGuardado(valor)) return valor
      } catch {
        // Conteúdo corrompido: tratado como ausência de sessão.
      }

      armazenamento.removeItem(CHAVE)
      return null
    },

    gravar(refresh: RefreshGuardado): void {
      armazenamento.setItem(
        CHAVE,
        JSON.stringify({
          refreshToken: refresh.refreshToken,
          refreshExpiraEm: refresh.refreshExpiraEm,
        }),
      )
    },

    limpar(): void {
      armazenamento.removeItem(CHAVE)
    },
  }
}

export type ArmazenamentoSessao = ReturnType<typeof criarArmazenamentoSessao>

function ehRefreshGuardado(valor: unknown): valor is RefreshGuardado {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    typeof (valor as RefreshGuardado).refreshToken === 'string' &&
    (valor as RefreshGuardado).refreshToken !== '' &&
    typeof (valor as RefreshGuardado).refreshExpiraEm === 'string'
  )
}
