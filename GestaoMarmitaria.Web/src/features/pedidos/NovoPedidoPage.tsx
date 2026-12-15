import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { hojeEmBrasilia } from '../../compartilhado/datas'
import { formatarMoeda } from '../../compartilhado/formatacao'
import { ErroApi } from '../../compartilhado/http'
import { useSessao } from '../autenticacao/sessaoContexto'
import { obterCardapio } from '../cardapio/api'
import { listarTodosOsClientes, type Cliente } from '../clientes/api'
import { TipoProduto, listarTodosOsProdutos } from '../produtos/api'
import { TipoEntrega, criarPedido } from './api'
import {
  montarCorpoPedido,
  montarOpcoesDeItens,
  separarErrosDosItens,
  type ErrosSeparados,
  type FormularioPedido,
  type OpcaoItem,
} from './novoPedido'

interface Catalogo {
  clientes: Cliente[]
  opcoes: OpcaoItem[]
}

type Carregamento =
  | { situacao: 'carregando' }
  | { situacao: 'pronto'; catalogo: Catalogo }
  | { situacao: 'erro'; mensagem: string }

export function NovoPedidoPage() {
  const { requisitarAutenticado } = useSessao()
  const [carregamento, setCarregamento] = useState<Carregamento>({ situacao: 'carregando' })

  useEffect(() => {
    const controle = new AbortController()
    const sinal = controle.signal

    Promise.all([
      listarTodosOsClientes(requisitarAutenticado, sinal),
      listarTodosOsProdutos(requisitarAutenticado, sinal),
      obterCardapio(requisitarAutenticado, hojeEmBrasilia(), sinal),
    ])
      .then(([clientes, produtos, cardapio]) => {
        const clientesPorNome = [...clientes].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

        setCarregamento({
          situacao: 'pronto',
          catalogo: { clientes: clientesPorNome, opcoes: montarOpcoesDeItens(cardapio, produtos) },
        })
      })
      .catch((erro: unknown) => {
        if (sinal.aborted) return
        const mensagem = erro instanceof Error ? erro.message : 'Falha ao carregar clientes e produtos.'
        setCarregamento({ situacao: 'erro', mensagem })
      })

    return () => controle.abort()
  }, [requisitarAutenticado])

  return (
    <main className="largo">
      <p>
        <Link to="/pedidos">← Voltar para a lista</Link>
      </p>
      <h1>Novo pedido</h1>

      {carregamento.situacao === 'carregando' && <p role="status">Carregando clientes e cardápio...</p>}
      {carregamento.situacao === 'erro' && (
        <p role="alert" className="erro">
          {carregamento.mensagem}
        </p>
      )}
      {carregamento.situacao === 'pronto' && <FormularioNovoPedido catalogo={carregamento.catalogo} />}
    </main>
  )
}

const FORMULARIO_INICIAL: FormularioPedido = {
  clienteId: '',
  tipoEntrega: TipoEntrega.Retirada,
  enderecoEntrega: '',
  observacoes: '',
  quantidades: {},
}

const SEM_ERROS: ErrosSeparados = { porProduto: {}, demais: {} }

function FormularioNovoPedido({ catalogo }: { catalogo: Catalogo }) {
  const { requisitarAutenticado } = useSessao()
  const navegar = useNavigate()
  const [formulario, setFormulario] = useState(FORMULARIO_INICIAL)
  const [enviando, setEnviando] = useState(false)
  const [erros, setErros] = useState(SEM_ERROS)
  const [erroGeral, setErroGeral] = useState<string | null>(null)

  const marmitas = catalogo.opcoes.filter((opcao) => opcao.tipo === TipoProduto.Marmita)
  const bebidas = catalogo.opcoes.filter((opcao) => opcao.tipo === TipoProduto.Bebida)

  function alterar(mudanca: Partial<FormularioPedido>) {
    setFormulario((atual) => ({ ...atual, ...mudanca }))
  }

  // Sugere o endereço do cadastro sem apagar o que já foi digitado: o pedido
  // guarda a própria cópia, e o atendente pode trocá-la.
  function escolherCliente(clienteId: string) {
    const cliente = catalogo.clientes.find((candidato) => String(candidato.id) === clienteId)

    setFormulario((atual) => ({
      ...atual,
      clienteId,
      enderecoEntrega: atual.enderecoEntrega.trim() === '' ? (cliente?.endereco ?? '') : atual.enderecoEntrega,
    }))
  }

  function alterarQuantidade(produtoId: number, quantidade: string) {
    setFormulario((atual) => ({ ...atual, quantidades: { ...atual.quantidades, [produtoId]: quantidade } }))
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    const corpo = montarCorpoPedido(formulario)
    setEnviando(true)
    setErros(SEM_ERROS)
    setErroGeral(null)

    try {
      const pedido = await criarPedido(requisitarAutenticado, corpo)
      navegar(`/pedidos/${pedido.id}`, { replace: true })
    } catch (erro) {
      if (erro instanceof ErroApi && erro.detalhe.tipo === 'validacao') {
        setErros(separarErrosDosItens(erro.detalhe.errosPorCampo, corpo.itens))
      }

      // Erros de regra (cliente inexistente, marmita fora do cardápio) e conflitos
      // vêm só com mensagem; os de validação também ganham a mensagem geral.
      setErroGeral(erro instanceof Error ? erro.message : 'Falha ao criar o pedido.')
      setEnviando(false)
    }
  }

  const ehEntrega = formulario.tipoEntrega === TipoEntrega.Entrega
  const errosForaDosCampos = Object.entries(erros.demais)
    .filter(([campo]) => !['clienteId', 'tipoEntrega', 'enderecoEntrega', 'observacoes', 'itens'].includes(campo))
    .flatMap(([, mensagens]) => mensagens)

  return (
    // noValidate: as regras (cliente, itens, endereço, limites) são as da API.
    <form onSubmit={enviar} noValidate>
      <div className="campo">
        <label htmlFor="pedido-cliente">Cliente</label>
        <select
          id="pedido-cliente"
          value={formulario.clienteId}
          onChange={(evento) => escolherCliente(evento.target.value)}
          aria-invalid={Boolean(erros.demais.clienteId)}
          aria-describedby={erros.demais.clienteId ? 'erro-clienteId' : undefined}
        >
          <option value="">Selecione...</option>
          {catalogo.clientes.map((cliente) => (
            <option key={cliente.id} value={cliente.id}>
              {cliente.nome} · {cliente.telefone}
            </option>
          ))}
        </select>
        <MensagensCampo id="erro-clienteId" mensagens={erros.demais.clienteId} />
      </div>

      <fieldset className="campo">
        <legend>Tipo</legend>
        <label>
          <input
            type="radio"
            name="tipoEntrega"
            checked={!ehEntrega}
            onChange={() => alterar({ tipoEntrega: TipoEntrega.Retirada })}
          />{' '}
          Retirada
        </label>
        <label>
          <input
            type="radio"
            name="tipoEntrega"
            checked={ehEntrega}
            onChange={() => alterar({ tipoEntrega: TipoEntrega.Entrega })}
          />{' '}
          Entrega (a taxa é definida pela API)
        </label>
        <MensagensCampo id="erro-tipoEntrega" mensagens={erros.demais.tipoEntrega} />
      </fieldset>

      {ehEntrega && (
        <div className="campo">
          <label htmlFor="pedido-endereco">Endereço de entrega</label>
          <textarea
            id="pedido-endereco"
            rows={2}
            value={formulario.enderecoEntrega}
            onChange={(evento) => alterar({ enderecoEntrega: evento.target.value })}
            aria-invalid={Boolean(erros.demais.enderecoEntrega)}
            aria-describedby={erros.demais.enderecoEntrega ? 'erro-enderecoEntrega' : undefined}
          />
          <MensagensCampo id="erro-enderecoEntrega" mensagens={erros.demais.enderecoEntrega} />
        </div>
      )}

      <h2>Marmitas do dia</h2>
      {marmitas.length === 0 ? (
        <p>Nenhuma marmita disponível no cardápio de hoje.</p>
      ) : (
        <TabelaOpcoes
          opcoes={marmitas}
          quantidades={formulario.quantidades}
          errosPorProduto={erros.porProduto}
          aoAlterar={alterarQuantidade}
        />
      )}

      <h2>Bebidas</h2>
      {bebidas.length === 0 ? (
        <p>Nenhuma bebida ativa.</p>
      ) : (
        <TabelaOpcoes
          opcoes={bebidas}
          quantidades={formulario.quantidades}
          errosPorProduto={erros.porProduto}
          aoAlterar={alterarQuantidade}
        />
      )}
      <MensagensCampo id="erro-itens" mensagens={erros.demais.itens} />

      <div className="campo">
        <label htmlFor="pedido-observacoes">Observações</label>
        <textarea
          id="pedido-observacoes"
          rows={2}
          value={formulario.observacoes}
          onChange={(evento) => alterar({ observacoes: evento.target.value })}
          aria-invalid={Boolean(erros.demais.observacoes)}
          aria-describedby={erros.demais.observacoes ? 'erro-observacoes' : undefined}
        />
        <MensagensCampo id="erro-observacoes" mensagens={erros.demais.observacoes} />
      </div>

      {erroGeral && (
        <div role="alert" className="erro">
          <p>{erroGeral}</p>
          {errosForaDosCampos.length > 0 && (
            <ul>
              {errosForaDosCampos.map((texto) => (
                <li key={texto}>{texto}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <button type="submit" disabled={enviando}>
        {enviando ? 'Criando...' : 'Criar pedido'}
      </button>
    </form>
  )
}

interface PropsTabela {
  opcoes: OpcaoItem[]
  quantidades: Record<number, string>
  errosPorProduto: Record<number, string[]>
  aoAlterar: (produtoId: number, quantidade: string) => void
}

function TabelaOpcoes({ opcoes, quantidades, errosPorProduto, aoAlterar }: PropsTabela) {
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">Produto</th>
          <th scope="col" className="numero">
            Preço atual
          </th>
          <th scope="col" className="numero">
            Quantidade
          </th>
        </tr>
      </thead>
      <tbody>
        {opcoes.map((opcao) => {
          const idCampo = `quantidade-${opcao.produtoId}`
          const mensagens = errosPorProduto[opcao.produtoId]

          return (
            <tr key={opcao.produtoId}>
              <td>
                <label htmlFor={idCampo}>{opcao.nome}</label>
              </td>
              <td className="numero">{formatarMoeda(opcao.preco)}</td>
              <td className="numero">
                <input
                  id={idCampo}
                  className="quantidade"
                  type="number"
                  min={0}
                  max={100}
                  inputMode="numeric"
                  value={quantidades[opcao.produtoId] ?? ''}
                  onChange={(evento) => aoAlterar(opcao.produtoId, evento.target.value)}
                  aria-invalid={Boolean(mensagens)}
                  aria-describedby={mensagens ? `erro-${idCampo}` : undefined}
                />
                <MensagensCampo id={`erro-${idCampo}`} mensagens={mensagens} />
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function MensagensCampo({ id, mensagens }: { id: string; mensagens: string[] | undefined }) {
  if (!mensagens?.length) return null

  return (
    <small id={id} className="erro">
      {mensagens.join(' ')}
    </small>
  )
}
