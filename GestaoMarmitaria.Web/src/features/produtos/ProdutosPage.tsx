import { useCallback } from 'react'
import { Link } from 'react-router'
import { formatarMoeda } from '../../compartilhado/formatacao'
import { PaginaAlemDaUltima, Paginacao } from '../../compartilhado/ControlesPaginacao'
import { TituloComAcao } from '../../compartilhado/TituloComAcao'
import type { ItensPaginados } from '../../compartilhado/paginacao'
import { useListaPaginada } from '../../compartilhado/useListaPaginada'
import { useSessao } from '../autenticacao/sessaoContexto'
import { NOME_TIPO_PRODUTO, excluirProduto, listarProdutos, type Produto } from './api'

export function ProdutosPage() {
  const { requisitarAutenticado, estado } = useSessao()
  const ehAdmin = estado.situacao === 'autenticada' && estado.sessao.perfil === 'Admin'

  const listar = useCallback(
    (consulta: { pagina: string | undefined }, sinal: AbortSignal) => listarProdutos(requisitarAutenticado, consulta, sinal),
    [requisitarAutenticado],
  )
  const { resultado, carregando, irParaPagina, excluindo, excluir, aviso, erroExclusao } = useListaPaginada(listar)

  function confirmarExclusao(produto: Produto) {
    if (!window.confirm(`Excluir o produto ${produto.nome}? Essa ação não pode ser desfeita.`)) return

    // 409: o produto está em pedidos ou no cardápio; para tirá-lo de venda, desative-o.
    void excluir(
      () => excluirProduto(requisitarAutenticado, produto.id),
      `Produto ${produto.nome} excluído.`,
      'Falha ao excluir o produto.',
    )
  }

  return (
    <main className="largo">
      <TituloComAcao titulo="Produtos">
        {ehAdmin && <Link to="/produtos/novo">+ Novo produto</Link>}
      </TituloComAcao>

      {aviso && <p role="status">{aviso}</p>}

      {erroExclusao && (
        <p role="alert" className="erro">
          {erroExclusao}
        </p>
      )}

      {carregando && <p role="status">Carregando produtos...</p>}

      {!carregando && resultado?.situacao === 'erro' && (
        <p role="alert" className="erro">
          {resultado.erro instanceof Error ? resultado.erro.message : 'Falha ao consultar os produtos.'}
        </p>
      )}

      {resultado?.situacao === 'pronto' && (
        <ListaProdutos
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
  pagina: ItensPaginados<Produto>
  desatualizada: boolean
  ehAdmin: boolean
  excluindo: boolean
  aoExcluir: (produto: Produto) => void
  aoMudarPagina: (pagina: number) => void
}

function ListaProdutos({ pagina, desatualizada, ehAdmin, excluindo, aoExcluir, aoMudarPagina }: PropsLista) {
  if (pagina.totalRegistros === 0) return <p>Nenhum produto cadastrado.</p>

  if (pagina.itens.length === 0) {
    return <PaginaAlemDaUltima nome="produto" aoVoltar={() => aoMudarPagina(1)} />
  }

  return (
    <div aria-busy={desatualizada} className={desatualizada ? 'desatualizada' : undefined}>
      <table>
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Nome</th>
            <th scope="col">Tipo</th>
            <th scope="col" className="numero">
              Preço
            </th>
            <th scope="col">Situação</th>
            <th scope="col">Descrição</th>
            {ehAdmin && <th scope="col">Ações</th>}
          </tr>
        </thead>
        <tbody>
          {pagina.itens.map((produto) => (
            <tr key={produto.id}>
              <td>{produto.id}</td>
              <td>{produto.nome}</td>
              <td>{NOME_TIPO_PRODUTO[produto.tipo] ?? produto.tipo}</td>
              <td className="numero">{formatarMoeda(produto.preco)}</td>
              <td>{produto.ativo ? 'Ativo' : 'Inativo'}</td>
              <td>{produto.descricao ?? '—'}</td>
              {ehAdmin && (
                <td className="acoes-linha">
                  <Link to={`/produtos/${produto.id}/editar`}>Editar</Link>
                  <button type="button" className="perigo" disabled={excluindo} onClick={() => aoExcluir(produto)}>
                    Excluir
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      <Paginacao pagina={pagina} nomes={['produto', 'produtos']} aoMudarPagina={aoMudarPagina} />
    </div>
  )
}
