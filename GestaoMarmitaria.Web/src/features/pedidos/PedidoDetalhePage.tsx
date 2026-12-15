import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { formatarDataHora, formatarMoeda } from '../../compartilhado/formatacao'
import { ErroApi } from '../../compartilhado/http'
import { useSessao } from '../autenticacao/sessaoContexto'
import {
  NOME_FORMA_PAGAMENTO,
  NOME_STATUS,
  NOME_TIPO_ENTREGA,
  StatusPedido,
  alterarStatus,
  obterHistorico,
  obterPagamento,
  obterPedido,
  obterReembolso,
  type HistoricoStatus,
  type Pagamento,
  type Pedido,
  type Reembolso,
} from './api'
import { podeCancelar, proximoStatus } from './fluxoStatus'

interface DadosPedido {
  pedido: Pedido
  historico: HistoricoStatus[]
  pagamento: Pagamento | null
  reembolso: Reembolso | null
}

type Resultado = { situacao: 'pronto'; dados: DadosPedido } | { situacao: 'erro'; erro: unknown }

export function PedidoDetalhePage() {
  const { id = '' } = useParams()
  const { requisitarAutenticado } = useSessao()
  const voltarPara = `/pedidos${lerBuscaDaLista(useLocation().state)}`

  // Cada alteração de status incrementa a versão para recarregar tudo: o
  // histórico e o próprio status vêm da API, não de uma atualização local.
  const [versao, setVersao] = useState(0)
  const chave = `${id}:${versao}`
  const [resultado, setResultado] = useState<{ chave: string; valor: Resultado } | null>(null)
  const carregando = resultado?.chave !== chave

  useEffect(() => {
    const controle = new AbortController()
    const sinal = controle.signal

    Promise.all([
      obterPedido(requisitarAutenticado, id, sinal),
      obterHistorico(requisitarAutenticado, id, sinal),
      obterPagamento(requisitarAutenticado, id, sinal),
      obterReembolso(requisitarAutenticado, id, sinal),
    ])
      .then(([pedido, historico, pagamento, reembolso]) =>
        setResultado({ chave, valor: { situacao: 'pronto', dados: { pedido, historico, pagamento, reembolso } } }),
      )
      .catch((erro: unknown) => {
        if (sinal.aborted) return
        setResultado({ chave, valor: { situacao: 'erro', erro } })
      })

    return () => controle.abort()
  }, [id, chave, requisitarAutenticado])

  return (
    <main className="largo">
      <p>
        <Link to={voltarPara}>← Voltar para a lista</Link>
      </p>

      {carregando && resultado === null && <p role="status">Carregando pedido...</p>}

      {resultado?.valor.situacao === 'erro' && <ErroCarregamento erro={resultado.valor.erro} />}

      {resultado?.valor.situacao === 'pronto' && (
        <DetalhePedido
          dados={resultado.valor.dados}
          atualizando={carregando}
          aoAlterarStatus={() => setVersao((atual) => atual + 1)}
        />
      )}
    </main>
  )
}

function ErroCarregamento({ erro }: { erro: unknown }) {
  if (erro instanceof ErroApi && erro.detalhe.tipo === 'naoEncontrado') {
    return <p role="alert">Pedido não encontrado.</p>
  }

  return (
    <p role="alert" className="erro">
      {erro instanceof Error ? erro.message : 'Falha ao carregar o pedido.'}
    </p>
  )
}

interface PropsDetalhe {
  dados: DadosPedido
  atualizando: boolean
  aoAlterarStatus: () => void
}

function DetalhePedido({ dados, atualizando, aoAlterarStatus }: PropsDetalhe) {
  const { pedido, historico, pagamento, reembolso } = dados

  return (
    <div aria-busy={atualizando} className={atualizando ? 'desatualizada' : undefined}>
      <h1>
        Pedido #{pedido.id} · {NOME_STATUS[pedido.status] ?? pedido.status}
      </h1>

      <dl className="resumo">
        <dt>Cliente</dt>
        <dd>{pedido.nomeCliente}</dd>
        <dt>Criado em</dt>
        <dd>{formatarDataHora(pedido.dataCriacao)}</dd>
        <dt>Tipo</dt>
        <dd>{NOME_TIPO_ENTREGA[pedido.tipoEntrega] ?? pedido.tipoEntrega}</dd>
        {pedido.enderecoEntrega && (
          <>
            <dt>Endereço</dt>
            <dd>{pedido.enderecoEntrega}</dd>
          </>
        )}
        {pedido.observacoes && (
          <>
            <dt>Observações</dt>
            <dd>{pedido.observacoes}</dd>
          </>
        )}
      </dl>

      <AcoesStatus pedido={pedido} aoAlterar={aoAlterarStatus} />

      <h2>Itens</h2>
      <TabelaItens pedido={pedido} />

      <h2>Pagamento</h2>
      <SecaoPagamento pagamento={pagamento} reembolso={reembolso} />

      <h2>Histórico de status</h2>
      <ListaHistorico historico={historico} />
    </div>
  )
}

function AcoesStatus({ pedido, aoAlterar }: { pedido: Pedido; aoAlterar: () => void }) {
  const { requisitarAutenticado } = useSessao()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const proximo = proximoStatus(pedido.status, pedido.tipoEntrega)
  const cancelavel = podeCancelar(pedido.status)

  if (proximo === null && !cancelavel) return null

  async function mudarPara(status: StatusPedido) {
    setEnviando(true)
    setErro(null)

    try {
      await alterarStatus(requisitarAutenticado, pedido.id, status)
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Falha ao alterar o status.')
    } finally {
      setEnviando(false)
    }

    // Recarrega também depois de um 409: outra pessoa pode ter mudado o pedido.
    aoAlterar()
  }

  function cancelar() {
    if (window.confirm(`Cancelar o pedido #${pedido.id}? Essa ação não pode ser desfeita.`)) {
      void mudarPara(StatusPedido.Cancelado)
    }
  }

  return (
    <section className="acoes-status" aria-label="Andamento">
      {proximo !== null && (
        <button type="button" disabled={enviando} onClick={() => void mudarPara(proximo)}>
          Marcar como {NOME_STATUS[proximo].toLowerCase()}
        </button>
      )}
      {cancelavel && (
        <button type="button" className="perigo" disabled={enviando} onClick={cancelar}>
          Cancelar pedido
        </button>
      )}
      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}
    </section>
  )
}

function TabelaItens({ pedido }: { pedido: Pedido }) {
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">Produto</th>
          <th scope="col" className="numero">
            Quantidade
          </th>
          <th scope="col" className="numero">
            Preço unitário
          </th>
          <th scope="col" className="numero">
            Subtotal
          </th>
        </tr>
      </thead>
      <tbody>
        {pedido.itens.map((item) => (
          <tr key={item.id}>
            <td>{item.nomeProduto}</td>
            <td className="numero">{item.quantidade}</td>
            <td className="numero">{formatarMoeda(item.precoUnitario)}</td>
            <td className="numero">{formatarMoeda(item.subtotal)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" colSpan={3}>
            Taxa de entrega
          </th>
          <td className="numero">{formatarMoeda(pedido.taxaEntrega)}</td>
        </tr>
        <tr>
          <th scope="row" colSpan={3}>
            Total
          </th>
          <td className="numero">
            <strong>{formatarMoeda(pedido.total)}</strong>
          </td>
        </tr>
      </tfoot>
    </table>
  )
}

function SecaoPagamento({ pagamento, reembolso }: { pagamento: Pagamento | null; reembolso: Reembolso | null }) {
  if (pagamento === null) return <p>Nenhum pagamento registrado.</p>

  return (
    <>
      <p>
        {NOME_FORMA_PAGAMENTO[pagamento.formaPagamento] ?? pagamento.formaPagamento} ·{' '}
        {formatarMoeda(pagamento.valor)} · pago em {formatarDataHora(pagamento.dataPagamento)}
        {pagamento.usuarioRegistroNome && ` · registrado por ${pagamento.usuarioRegistroNome}`}
      </p>
      {reembolso && (
        <p>
          Reembolsado: {formatarMoeda(reembolso.valor)} em {formatarDataHora(reembolso.dataReembolso)}
          {reembolso.usuarioRegistroNome && ` · registrado por ${reembolso.usuarioRegistroNome}`}
        </p>
      )}
    </>
  )
}

function ListaHistorico({ historico }: { historico: HistoricoStatus[] }) {
  if (historico.length === 0) return <p>Nenhuma alteração de status.</p>

  return (
    <ol className="historico">
      {historico.map((alteracao) => (
        <li key={alteracao.id}>
          {formatarDataHora(alteracao.dataAlteracao)}:{' '}
          {NOME_STATUS[alteracao.statusAnterior] ?? alteracao.statusAnterior} →{' '}
          {NOME_STATUS[alteracao.statusNovo] ?? alteracao.statusNovo}
          {alteracao.usuarioNome && ` · por ${alteracao.usuarioNome}`}
        </li>
      ))}
    </ol>
  )
}

/** A lista envia a própria busca (`?status=...`) para o "voltar" manter os filtros. */
function lerBuscaDaLista(estado: unknown): string {
  if (typeof estado === 'object' && estado !== null && 'buscaDaLista' in estado) {
    const { buscaDaLista } = estado as { buscaDaLista: unknown }
    if (typeof buscaDaLista === 'string' && buscaDaLista.startsWith('?')) return buscaDaLista
  }

  return ''
}
