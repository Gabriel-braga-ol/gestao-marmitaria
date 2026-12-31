import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { Campo } from '../../compartilhado/Campo'
import { hojeEmBrasilia } from '../../compartilhado/datas'
import { formatarData, formatarMoeda } from '../../compartilhado/formatacao'
import { useAcaoComRecarga } from '../../compartilhado/useAcaoComRecarga'
import { useSessao } from '../autenticacao/sessaoContexto'
import { listarTodosOsProdutos, type Produto } from '../produtos/api'
import { alterarDisponibilidade, incluirNoCardapio, obterCardapio, type ItemCardapio } from './api'
import { lerDataDaBusca, marmitasParaIncluir } from './cardapioDoDia'

type Resultado = { situacao: 'pronto'; itens: ItemCardapio[] } | { situacao: 'erro'; erro: unknown }

type Catalogo = { situacao: 'pronto'; produtos: Produto[] } | { situacao: 'erro'; erro: unknown }

export function CardapioPage() {
  const { requisitarAutenticado, estado } = useSessao()
  const ehAdmin = estado.situacao === 'autenticada' && estado.sessao.perfil === 'Admin'
  const [parametros, setParametros] = useSearchParams()
  const hoje = hojeEmBrasilia()
  const data = lerDataDaBusca(parametros, hoje)

  // Cada ação incrementa a versão para recarregar o dia: disponibilidade e
  // itens vêm da API, não de uma atualização local.
  const [versao, setVersao] = useState(0)
  const chave = `${data}:${versao}`
  const [resultado, setResultado] = useState<{ chave: string; valor: Resultado } | null>(null)
  const carregando = resultado?.chave !== chave
  const recarregar = () => setVersao((atual) => atual + 1)

  // Só o Admin inclui itens; os produtos servem apenas para montar a escolha.
  const [catalogo, setCatalogo] = useState<Catalogo | null>(null)

  useEffect(() => {
    const controle = new AbortController()

    obterCardapio(requisitarAutenticado, data, controle.signal)
      .then((itens) => setResultado({ chave, valor: { situacao: 'pronto', itens } }))
      .catch((erro: unknown) => {
        if (controle.signal.aborted) return
        setResultado({ chave, valor: { situacao: 'erro', erro } })
      })

    return () => controle.abort()
  }, [chave, data, requisitarAutenticado])

  useEffect(() => {
    if (!ehAdmin) return

    const controle = new AbortController()

    listarTodosOsProdutos(requisitarAutenticado, controle.signal)
      .then((produtos) => setCatalogo({ situacao: 'pronto', produtos }))
      .catch((erro: unknown) => {
        if (controle.signal.aborted) return
        setCatalogo({ situacao: 'erro', erro })
      })

    return () => controle.abort()
  }, [ehAdmin, requisitarAutenticado])

  function irParaData(novaData: string) {
    setParametros(novaData === '' || novaData === hoje ? {} : { data: novaData })
  }

  return (
    <main className="largo">
      <h1>
        Cardápio de {formatarData(data)}
        {data === hoje && ' (hoje)'}
      </h1>

      <div className="filtros">
        <Campo id="cardapio-data" rotulo="Data">
          <input id="cardapio-data" type="date" value={data} onChange={(evento) => irParaData(evento.target.value)} />
        </Campo>
        <div className="acoes">
          <button type="button" disabled={data === hoje} onClick={() => irParaData(hoje)}>
            Hoje
          </button>
        </div>
      </div>

      {carregando && <p role="status">Carregando cardápio...</p>}

      {!carregando && resultado?.valor.situacao === 'erro' && (
        <p role="alert" className="erro">
          {resultado.valor.erro instanceof Error ? resultado.valor.erro.message : 'Falha ao consultar o cardápio.'}
        </p>
      )}

      {resultado?.valor.situacao === 'pronto' && (
        <>
          <ItensDoDia itens={resultado.valor.itens} desatualizada={carregando} aoAtualizar={recarregar} />

          {ehAdmin && (
            <InclusaoNoCardapio
              key={data}
              data={data}
              catalogo={catalogo}
              itensDoDia={resultado.valor.itens}
              aoAtualizar={recarregar}
            />
          )}
        </>
      )}
    </main>
  )
}

interface PropsItens {
  itens: ItemCardapio[]
  desatualizada: boolean
  aoAtualizar: () => void
}

function ItensDoDia({ itens, desatualizada, aoAtualizar }: PropsItens) {
  const { requisitarAutenticado } = useSessao()
  const { enviando, erro, executar } = useAcaoComRecarga(aoAtualizar)

  function alternar(item: ItemCardapio) {
    void executar(
      () => alterarDisponibilidade(requisitarAutenticado, item.id, !item.disponivel),
      'Falha ao alterar a disponibilidade.',
    )
  }

  return (
    <section aria-busy={desatualizada} className={desatualizada ? 'desatualizada' : undefined}>
      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}

      {itens.length === 0 ? (
        <p>Nenhuma marmita no cardápio deste dia.</p>
      ) : (
        <table>
          <caption>O preço é o atual do produto; o do pedido fica gravado na venda.</caption>
          <thead>
            <tr>
              <th scope="col">Marmita</th>
              <th scope="col" className="numero">
                Preço
              </th>
              <th scope="col">Disponibilidade</th>
              <th scope="col">Ação</th>
            </tr>
          </thead>
          <tbody>
            {itens.map((item) => (
              <tr key={item.id}>
                <td>{item.nomeProduto}</td>
                <td className="numero">{formatarMoeda(item.preco)}</td>
                <td>{item.disponivel ? 'Disponível' : 'Indisponível'}</td>
                <td>
                  <button type="button" disabled={enviando} onClick={() => alternar(item)}>
                    {item.disponivel ? 'Marcar como indisponível' : 'Marcar como disponível'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

interface PropsInclusao {
  data: string
  catalogo: Catalogo | null
  itensDoDia: ItemCardapio[]
  aoAtualizar: () => void
}

function InclusaoNoCardapio({ data, catalogo, itensDoDia, aoAtualizar }: PropsInclusao) {
  const { requisitarAutenticado } = useSessao()
  const { enviando, erro, executar } = useAcaoComRecarga(aoAtualizar)
  const [produtoEscolhido, setProdutoEscolhido] = useState('')

  if (catalogo === null) return <p role="status">Carregando marmitas...</p>

  if (catalogo.situacao === 'erro') {
    return (
      <p role="alert" className="erro">
        {catalogo.erro instanceof Error ? catalogo.erro.message : 'Falha ao carregar as marmitas.'}
      </p>
    )
  }

  const opcoes = marmitasParaIncluir(catalogo.produtos, itensDoDia)

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    // 400 (produto inativo ou que não é marmita) e 409 (já no cardápio) aparecem como mensagem.
    void executar(
      () => incluirNoCardapio(requisitarAutenticado, { data, produtoId: Number(produtoEscolhido) || 0 }),
      'Falha ao incluir no cardápio.',
    )
    setProdutoEscolhido('')
  }

  return (
    <section>
      <h2>Incluir marmita</h2>

      {opcoes.length === 0 ? (
        <p>Todas as marmitas ativas já estão no cardápio deste dia.</p>
      ) : (
        <form className="acoes-status" onSubmit={enviar}>
          <label className="campo">
            Marmita
            <select value={produtoEscolhido} onChange={(evento) => setProdutoEscolhido(evento.target.value)}>
              <option value="">Selecione...</option>
              {opcoes.map((produto) => (
                <option key={produto.id} value={produto.id}>
                  {produto.nome} · {formatarMoeda(produto.preco)}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={enviando || produtoEscolhido === ''}>
            Incluir no cardápio
          </button>
        </form>
      )}

      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}
    </section>
  )
}
