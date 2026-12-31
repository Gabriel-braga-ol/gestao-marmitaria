import { useCallback } from 'react'
import { Link } from 'react-router'
import { formatarTelefone } from '../../compartilhado/formatacao'
import { PaginaAlemDaUltima, Paginacao } from '../../compartilhado/ControlesPaginacao'
import { TituloComAcao } from '../../compartilhado/TituloComAcao'
import type { ItensPaginados } from '../../compartilhado/paginacao'
import { useListaPaginada } from '../../compartilhado/useListaPaginada'
import { useSessao } from '../autenticacao/sessaoContexto'
import { excluirCliente, listarClientes, type Cliente } from './api'

export function ClientesPage() {
  const { requisitarAutenticado, estado } = useSessao()
  const ehAdmin = estado.situacao === 'autenticada' && estado.sessao.perfil === 'Admin'

  const listar = useCallback(
    (consulta: { pagina: string | undefined }, sinal: AbortSignal) => listarClientes(requisitarAutenticado, consulta, sinal),
    [requisitarAutenticado],
  )
  const { resultado, carregando, irParaPagina, excluindo, excluir, aviso, erroExclusao } = useListaPaginada(listar)

  function confirmarExclusao(cliente: Cliente) {
    if (!window.confirm(`Excluir o cliente ${cliente.nome}? Essa ação não pode ser desfeita.`)) return

    // 409: o cliente tem pedidos, e o histórico não pode ser apagado.
    void excluir(
      () => excluirCliente(requisitarAutenticado, cliente.id),
      `Cliente ${cliente.nome} excluído.`,
      'Falha ao excluir o cliente.',
    )
  }

  return (
    <main className="largo">
      <TituloComAcao titulo="Clientes">
        <Link to="/clientes/novo">+ Novo cliente</Link>
      </TituloComAcao>

      {aviso && <p role="status">{aviso}</p>}

      {erroExclusao && (
        <p role="alert" className="erro">
          {erroExclusao}
        </p>
      )}

      {carregando && <p role="status">Carregando clientes...</p>}

      {!carregando && resultado?.situacao === 'erro' && (
        <p role="alert" className="erro">
          {resultado.erro instanceof Error ? resultado.erro.message : 'Falha ao consultar os clientes.'}
        </p>
      )}

      {resultado?.situacao === 'pronto' && (
        <ListaClientes
          pagina={resultado.pagina}
          desatualizada={carregando}
          ehAdmin={ehAdmin}
          excluindo={excluindo}
          aoExcluir={confirmarExclusao}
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
