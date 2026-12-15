import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { formatarDataHora, formatarMoeda } from '../../compartilhado/formatacao'
import { ErroApi } from '../../compartilhado/http'
import type { ItensPaginados } from '../../compartilhado/paginacao'
import { useSessao } from '../autenticacao/sessaoContexto'
import { NOME_STATUS, NOME_TIPO_ENTREGA, listarPedidos, type Pedido } from './api'
import {
  CAMPOS_FILTRO,
  FILTROS_VAZIOS,
  lerFiltros,
  montarConsulta,
  montarParametros,
  type CampoFiltro,
  type FiltrosPedidos,
} from './filtrosPedidos'

type Resultado =
  | { situacao: 'pronto'; pagina: ItensPaginados<Pedido> }
  | { situacao: 'erro'; erro: unknown }

type ErrosPorCampo = Record<string, string[]>

export function PedidosPage() {
  const { requisitarAutenticado } = useSessao()
  const [parametros, setParametros] = useSearchParams()
  const busca = parametros.toString()

  // O resultado guarda a busca que o gerou: enquanto a da URL for outra, a lista
  // está carregando, e a anterior continua na tela para não piscar.
  const [resultado, setResultado] = useState<{ busca: string; valor: Resultado } | null>(null)
  const carregando = resultado?.busca !== busca

  useEffect(() => {
    const controle = new AbortController()

    listarPedidos(requisitarAutenticado, montarConsulta(new URLSearchParams(busca)), controle.signal)
      .then((pagina) => setResultado({ busca, valor: { situacao: 'pronto', pagina } }))
      .catch((erro: unknown) => {
        if (controle.signal.aborted) return
        setResultado({ busca, valor: { situacao: 'erro', erro } })
      })

    return () => controle.abort()
  }, [busca, requisitarAutenticado])

  const erroAtual = !carregando && resultado?.valor.situacao === 'erro' ? resultado.valor.erro : null
  const errosPorCampo = lerErrosPorCampo(erroAtual)

  function irParaPagina(pagina: number) {
    setParametros(montarParametros(lerFiltros(parametros), pagina))
  }

  return (
    <main className="largo">
      <div className="titulo-com-acao">
        <h1>Pedidos</h1>
        <Link to="/pedidos/novo">+ Novo pedido</Link>
      </div>

      <FormularioFiltros
        key={busca}
        filtrosIniciais={lerFiltros(parametros)}
        errosPorCampo={errosPorCampo}
        aoFiltrar={(filtros) => setParametros(montarParametros(filtros))}
        aoLimpar={() => setParametros(new URLSearchParams())}
      />

      {carregando && <p role="status">Carregando pedidos...</p>}

      {erroAtual !== null && <MensagemErro erro={erroAtual} errosPorCampo={errosPorCampo} />}

      {resultado?.valor.situacao === 'pronto' && (
        <ListaPedidos
          pagina={resultado.valor.pagina}
          desatualizada={carregando}
          aoMudarPagina={irParaPagina}
        />
      )}
    </main>
  )
}

interface PropsFormulario {
  filtrosIniciais: FiltrosPedidos
  errosPorCampo: ErrosPorCampo
  aoFiltrar: (filtros: FiltrosPedidos) => void
  aoLimpar: () => void
}

function FormularioFiltros({ filtrosIniciais, errosPorCampo, aoFiltrar, aoLimpar }: PropsFormulario) {
  const [filtros, setFiltros] = useState(filtrosIniciais)

  function alterar(campo: CampoFiltro, valor: string) {
    setFiltros((atuais) => ({ ...atuais, [campo]: valor }))
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    aoFiltrar(filtros)
  }

  function propsDoCampo(campo: CampoFiltro) {
    const temErro = (errosPorCampo[campo]?.length ?? 0) > 0

    return {
      id: `filtro-${campo}`,
      value: filtros[campo],
      'aria-invalid': temErro,
      'aria-describedby': temErro ? `erro-${campo}` : undefined,
    }
  }

  return (
    // noValidate: período invertido, cliente e status são validados pela API.
    <form className="filtros" onSubmit={enviar} noValidate>
      <div className="campo">
        <label htmlFor="filtro-status">Status</label>
        <select {...propsDoCampo('status')} onChange={(evento) => alterar('status', evento.target.value)}>
          <option value="">Todos</option>
          {Object.entries(NOME_STATUS).map(([valor, nome]) => (
            <option key={valor} value={valor}>
              {nome}
            </option>
          ))}
        </select>
        <ErroDoCampo campo="status" errosPorCampo={errosPorCampo} />
      </div>

      <div className="campo">
        <label htmlFor="filtro-clienteId">Cliente (ID)</label>
        <input
          {...propsDoCampo('clienteId')}
          type="number"
          min={1}
          inputMode="numeric"
          onChange={(evento) => alterar('clienteId', evento.target.value)}
        />
        <ErroDoCampo campo="clienteId" errosPorCampo={errosPorCampo} />
      </div>

      <div className="campo">
        <label htmlFor="filtro-dataInicial">Criado de</label>
        <input
          {...propsDoCampo('dataInicial')}
          type="date"
          onChange={(evento) => alterar('dataInicial', evento.target.value)}
        />
        <ErroDoCampo campo="dataInicial" errosPorCampo={errosPorCampo} />
      </div>

      <div className="campo">
        <label htmlFor="filtro-dataFinal">Criado até</label>
        <input
          {...propsDoCampo('dataFinal')}
          type="date"
          onChange={(evento) => alterar('dataFinal', evento.target.value)}
        />
        <ErroDoCampo campo="dataFinal" errosPorCampo={errosPorCampo} />
      </div>

      <div className="campo">
        <label htmlFor="filtro-pago">Pagamento</label>
        <select {...propsDoCampo('pago')} onChange={(evento) => alterar('pago', evento.target.value)}>
          <option value="">Todos</option>
          <option value="true">Pago</option>
          <option value="false">Não pago</option>
        </select>
        <ErroDoCampo campo="pago" errosPorCampo={errosPorCampo} />
      </div>

      <div className="campo">
        <label htmlFor="filtro-reembolsoPendente">Reembolso</label>
        <select
          {...propsDoCampo('reembolsoPendente')}
          onChange={(evento) => alterar('reembolsoPendente', evento.target.value)}
        >
          <option value="">Todos</option>
          <option value="true">Pendente</option>
          <option value="false">Sem pendência</option>
        </select>
        <ErroDoCampo campo="reembolsoPendente" errosPorCampo={errosPorCampo} />
      </div>

      <div className="acoes">
        <button type="submit">Filtrar</button>
        <button
          type="button"
          onClick={() => {
            setFiltros(FILTROS_VAZIOS)
            aoLimpar()
          }}
        >
          Limpar
        </button>
      </div>
    </form>
  )
}

function ErroDoCampo({ campo, errosPorCampo }: { campo: CampoFiltro; errosPorCampo: ErrosPorCampo }) {
  const mensagens = errosPorCampo[campo]

  if (!mensagens?.length) return null

  return (
    <small id={`erro-${campo}`} className="erro">
      {mensagens.join(' ')}
    </small>
  )
}

function MensagemErro({ erro, errosPorCampo }: { erro: unknown; errosPorCampo: ErrosPorCampo }) {
  // Erros de validação de campos do formulário já aparecem junto a cada campo;
  // aqui ficam a mensagem geral e os de campos fora dele (como a página).
  const errosForaDoFormulario = Object.entries(errosPorCampo)
    .filter(([campo]) => !(CAMPOS_FILTRO as readonly string[]).includes(campo))
    .flatMap(([, mensagens]) => mensagens)

  const mensagem = erro instanceof Error ? erro.message : 'Falha ao consultar os pedidos.'

  return (
    <div role="alert" className="erro">
      <p>{mensagem}</p>
      {errosForaDoFormulario.length > 0 && (
        <ul>
          {errosForaDoFormulario.map((texto) => (
            <li key={texto}>{texto}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

interface PropsLista {
  pagina: ItensPaginados<Pedido>
  desatualizada: boolean
  aoMudarPagina: (pagina: number) => void
}

function ListaPedidos({ pagina, desatualizada, aoMudarPagina }: PropsLista) {
  const buscaDaLista = useLocation().search

  if (pagina.totalRegistros === 0) {
    return <p>Nenhum pedido encontrado.</p>
  }

  // A API devolve página vazia, sem erro, quando ela passa da última.
  if (pagina.itens.length === 0) {
    return (
      <p>
        Nenhum pedido nesta página.{' '}
        <button type="button" onClick={() => aoMudarPagina(1)}>
          Ir para a primeira página
        </button>
      </p>
    )
  }

  return (
    <div aria-busy={desatualizada} className={desatualizada ? 'desatualizada' : undefined}>
      <table>
        <thead>
          <tr>
            <th scope="col">Pedido</th>
            <th scope="col">Criado em</th>
            <th scope="col">Cliente</th>
            <th scope="col">Tipo</th>
            <th scope="col">Status</th>
            <th scope="col" className="numero">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {pagina.itens.map((pedido) => (
            <tr key={pedido.id}>
              <td>
                <Link to={`/pedidos/${pedido.id}`} state={{ buscaDaLista }}>
                  #{pedido.id}
                </Link>
              </td>
              <td>{formatarDataHora(pedido.dataCriacao)}</td>
              <td>{pedido.nomeCliente}</td>
              <td>{NOME_TIPO_ENTREGA[pedido.tipoEntrega] ?? pedido.tipoEntrega}</td>
              <td>{NOME_STATUS[pedido.status] ?? pedido.status}</td>
              <td className="numero">{formatarMoeda(pedido.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <nav className="paginacao" aria-label="Paginação">
        <button
          type="button"
          disabled={pagina.pagina <= 1}
          onClick={() => aoMudarPagina(pagina.pagina - 1)}
        >
          Anterior
        </button>
        <span>
          Página {pagina.pagina} de {pagina.totalPaginas} · {pagina.totalRegistros}{' '}
          {pagina.totalRegistros === 1 ? 'pedido' : 'pedidos'}
        </span>
        <button
          type="button"
          disabled={pagina.pagina >= pagina.totalPaginas}
          onClick={() => aoMudarPagina(pagina.pagina + 1)}
        >
          Próxima
        </button>
      </nav>
    </div>
  )
}

function lerErrosPorCampo(erro: unknown): ErrosPorCampo {
  return erro instanceof ErroApi && erro.detalhe.tipo === 'validacao' ? erro.detalhe.errosPorCampo : {}
}
