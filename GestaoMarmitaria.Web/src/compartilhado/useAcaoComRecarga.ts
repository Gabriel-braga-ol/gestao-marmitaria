import { useState } from 'react'

/**
 * Envia uma ação e recarrega a tela depois, também num 409: outra pessoa pode
 * ter mudado o registro, e o que vale é o estado atual da API.
 */
export function useAcaoComRecarga(aoAtualizar: () => void) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function executar(acao: () => Promise<unknown>, mensagemPadrao: string) {
    setEnviando(true)
    setErro(null)

    try {
      await acao()
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : mensagemPadrao)
    } finally {
      setEnviando(false)
    }

    aoAtualizar()
  }

  return { enviando, erro, executar }
}
