import { useEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { lerAviso } from './avisoNavegacao'
import type { ItensPaginados } from './paginacao'

export type ResultadoLista<T> = { situacao: 'pronto'; pagina: ItensPaginados<T> } | { situacao: 'erro'; erro: unknown }

type ListarPagina<T> = (consulta: { pagina: string | undefined }, sinal: AbortSignal) => Promise<ItensPaginados<T>>

/**
 * Lista paginada com a página na URL e exclusão de registros.
 * `listar` precisa ser estável (useCallback), pois a troca dela recarrega a lista.
 */
export function useListaPaginada<T>(listar: ListarPagina<T>) {
  const [parametros, setParametros] = useSearchParams()
  const avisoDoFormulario = lerAviso(useLocation().state)

  // A página vem da URL como está; um valor inválido volta como erro da API.
  const pagina = parametros.get('pagina') ?? undefined

  // Cada exclusão incrementa a versão para recarregar a página atual da API.
  const [versao, setVersao] = useState(0)
  const chave = `${pagina ?? ''}:${versao}`
  const [resultado, setResultado] = useState<{ chave: string; valor: ResultadoLista<T> } | null>(null)
  const carregando = resultado?.chave !== chave

  const [excluindo, setExcluindo] = useState(false)
  // Depois de uma exclusão, o resultado dela substitui o aviso que veio do formulário.
  const [exclusao, setExclusao] = useState<{ sucesso: boolean; mensagem: string } | null>(null)

  useEffect(() => {
    const controle = new AbortController()

    listar({ pagina }, controle.signal)
      .then((itens) => setResultado({ chave, valor: { situacao: 'pronto', pagina: itens } }))
      .catch((erro: unknown) => {
        if (controle.signal.aborted) return
        setResultado({ chave, valor: { situacao: 'erro', erro } })
      })

    return () => controle.abort()
  }, [chave, pagina, listar])

  function irParaPagina(numero: number) {
    setExclusao(null)
    setParametros(numero > 1 ? { pagina: String(numero) } : {})
  }

  /** Exclui e recarrega a página também depois de uma recusa (409), com a mensagem da API. */
  async function excluir(acao: () => Promise<void>, mensagemSucesso: string, mensagemFalha: string) {
    setExcluindo(true)
    setExclusao(null)

    try {
      await acao()
      setExclusao({ sucesso: true, mensagem: mensagemSucesso })
    } catch (falha) {
      setExclusao({ sucesso: false, mensagem: falha instanceof Error ? falha.message : mensagemFalha })
    } finally {
      setExcluindo(false)
    }

    setVersao((atual) => atual + 1)
  }

  return {
    resultado: resultado?.valor ?? null,
    carregando,
    irParaPagina,
    excluindo,
    excluir,
    aviso: exclusao === null ? avisoDoFormulario : exclusao.sucesso ? exclusao.mensagem : null,
    erroExclusao: exclusao?.sucesso === false ? exclusao.mensagem : null,
  }
}
