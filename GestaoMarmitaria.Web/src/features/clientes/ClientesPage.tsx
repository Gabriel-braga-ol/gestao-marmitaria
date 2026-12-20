import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { formatarTelefone } from '../../compartilhado/formatacao'
import { PaginaAlemDaUltima, Paginacao } from '../../compartilhado/ControlesPaginacao'
import type { ItensPaginados } from '../../compartilhado/paginacao'
import { useSessao } from '../autenticacao/sessaoContexto'
import { excluirCliente, listarClientes, type Cliente } from './api'

type Resultado = { situacao: 'pronto'; pagina: ItensPaginados<Cliente> } | { situacao: 'erro'; erro: unknown }

export function ClientesPage() {
  const { requisitarAutenticado, estado } = useSessao()
  const ehAdmin = estado.situacao === 'autenticada' && estado.sessao.perfil === 'Admin'
  const [parametros, setParametros] = useSearchParams()
  const avisoDoFormulario = lerAviso(useLocation().state)

  // A página vem da URL como está; um valor inválido volta como erro da API.
  const pagina = parametros.get('pagina') ?? undefined

  // Cada exclusão incrementa a versão para recarregar a página atual da API.
  const [versao, setVersao] = useState(0)
  const chave = `${pagina ?? ''}:${versao}`
  const [resultado, setResultado] = useState<{ chave: string; valor: Resultado } | null>(null)
  const carregando = resultado?.chave !== chave

  const [excluindo, setExcluindo] = useState(false)
  // Depois de uma exclusão, o resultado dela substitui o aviso que veio do formulário.
  const [exclusao, setExclusao] = useState<{ sucesso: boolean; mensagem: string } | null>(null)
  const aviso = exclusao === null ? avisoDoFormulario : exclusao.sucesso ? exclusao.mensagem : null
  const erroExclusao = exclusao?.sucesso === false ? exclusao.mensagem : null

  useEffect(() => {
    const controle = new AbortController()

    listarClientes(requisitarAutenticado, { pagina }, controle.signal)
      .then((itens) => setResultado({ chave, valor: { situacao: 'pronto', pagina: itens } }))
      .catch((erro: unknown) => {
        if (controle.signal.aborted) return
        setResultado({ chave, valor: { situacao: 'erro', erro } })
      })

    return () => controle.abort()
  }, [chave, pagina, requisitarAutenticado])

  function irParaPagina(numero: number) {
    setExclusao(null)
    setParametros(numero > 1 ? { pagina: String(numero) } : {})
  }

  async function excluir(cliente: Cliente) {
    if (!window.confirm(`Excluir o cliente ${cliente.nome}? Essa ação não pode ser desfeita.`)) return

    setExcluindo(true)
    setExclusao(null)

    try {
      await excluirCliente(requisitarAutenticado, cliente.id)
      setExclusao({ sucesso: true, mensagem: `Cliente ${cliente.nome} excluído.` })
    } catch (falha) {
      // 409: o cliente tem pedidos, e o histórico não pode ser apagado.
      const mensagem = falha instanceof Error ? falha.message : 'Falha ao excluir o cliente.'
      setExclusao({ sucesso: false, mensagem })
    } finally {
      setExcluindo(false)
    }

    setVersao((atual) => atual + 1)
  }

  return (
    <main className="largo">
      <div className="titulo-com-acao">
        <h1>Clientes</h1>
        <Link to="/clientes/novo">+ Novo cliente</Link>
      </div>

      {aviso && <p role="status">{aviso}</p>}

      {erroExclusao && (
        <p role="alert" className="erro">
          {erroExclusao}
        </p>
      )}

      {carregando && <p role="status">Carregando clientes...</p>}

      {!carregando && resultado?.valor.situacao === 'erro' && (
        <p role="alert" className="erro">
          {resultado.valor.erro instanceof Error ? resultado.valor.erro.message : 'Falha ao consultar os clientes.'}
        </p>
      )}

      {resultado?.valor.situacao === 'pronto' && (
        <ListaClientes
          pagina={resultado.valor.pagina}
          desatualizada={carregando}
          ehAdmin={ehAdmin}
          excluindo={excluindo}
          aoExcluir={(cliente) => void excluir(cliente)}
          aoMudarPagina={irParaPagina}
        />
      )}
    </main>
  )
}

interface PropsLista {
  pagina: ItensPaginados<Cliente>
  desatualizada: boolean
  ehAdmin: boolean
  excluindo: boolean
  aoExcluir: (cliente: Cliente) => void
  aoMudarPagina: (pagina: number) => void
}

function ListaClientes({ pagina, desatualizada, ehAdmin, excluindo, aoExcluir, aoMudarPagina }: PropsLista) {
  if (pagina.totalRegistros === 0) return <p>Nenhum cliente cadastrado.</p>

  if (pagina.itens.length === 0) {
    return <PaginaAlemDaUltima nome="cliente" aoVoltar={() => aoMudarPagina(1)} />
  }

  return (
    <div aria-busy={desatualizada} className={desatualizada ? 'desatualizada' : undefined}>
      <table>
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Nome</th>
            <th scope="col">Telefone</th>
            <th scope="col">Endereço</th>
            {ehAdmin && <th scope="col">Ações</th>}
          </tr>
        </thead>
        <tbody>
          {pagina.itens.map((cliente) => (
            <tr key={cliente.id}>
              <td>{cliente.id}</td>
              <td>{cliente.nome}</td>
              <td>{formatarTelefone(cliente.telefone)}</td>
              <td>{cliente.endereco ?? '—'}</td>
              {ehAdmin && (
                <td className="acoes-linha">
                  <Link to={`/clientes/${cliente.id}/editar`}>Editar</Link>
                  <button type="button" className="perigo" disabled={excluindo} onClick={() => aoExcluir(cliente)}>
                    Excluir
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      <Paginacao pagina={pagina} nomes={['cliente', 'clientes']} aoMudarPagina={aoMudarPagina} />
    </div>
  )
}

/** O formulário volta para a lista com um aviso do que foi gravado. */
function lerAviso(estado: unknown): string | null {
  if (typeof estado === 'object' && estado !== null && 'aviso' in estado) {
    const { aviso } = estado as { aviso: unknown }
    if (typeof aviso === 'string') return aviso
  }

  return null
}
