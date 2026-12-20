import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ErroApi } from '../../compartilhado/http'
import { MensagensCampo } from '../../compartilhado/MensagensCampo'
import { useSessao } from '../autenticacao/sessaoContexto'
import { NOME_TIPO_PRODUTO, atualizarProduto, criarProduto, obterProduto } from './api'
import {
  CAMPOS_PRODUTO,
  FORMULARIO_PRODUTO_VAZIO,
  montarCorpoAtualizacaoProduto,
  montarCorpoNovoProduto,
  preencherFormulario,
  type FormularioProduto,
} from './formularioProduto'

type Carregamento =
  | { situacao: 'carregando' }
  | { situacao: 'pronto'; formulario: FormularioProduto }
  | { situacao: 'erro'; erro: unknown }

/** `/produtos/novo` cadastra; `/produtos/:id/editar` carrega e atualiza. Os dois só para Admin. */
export function ProdutoFormularioPage() {
  const { id } = useParams()
  const { requisitarAutenticado } = useSessao()
  const [carregamento, setCarregamento] = useState<{ id: string; valor: Carregamento } | null>(null)

  useEffect(() => {
    if (id === undefined) return

    const controle = new AbortController()

    obterProduto(requisitarAutenticado, id, controle.signal)
      .then((produto) => setCarregamento({ id, valor: { situacao: 'pronto', formulario: preencherFormulario(produto) } }))
      .catch((erro: unknown) => {
        if (controle.signal.aborted) return
        setCarregamento({ id, valor: { situacao: 'erro', erro } })
      })

    return () => controle.abort()
  }, [id, requisitarAutenticado])

  const estadoAtual: Carregamento =
    id === undefined
      ? { situacao: 'pronto', formulario: FORMULARIO_PRODUTO_VAZIO }
      : carregamento?.id === id
        ? carregamento.valor
        : { situacao: 'carregando' }

  return (
    <main>
      <p>
        <Link to="/produtos">← Voltar para a lista</Link>
      </p>
      <h1>{id === undefined ? 'Novo produto' : `Editar produto #${id}`}</h1>

      {estadoAtual.situacao === 'carregando' && <p role="status">Carregando produto...</p>}

      {estadoAtual.situacao === 'erro' && (
        <p role="alert" className="erro">
          {estadoAtual.erro instanceof ErroApi && estadoAtual.erro.detalhe.tipo === 'naoEncontrado'
            ? 'Produto não encontrado.'
            : estadoAtual.erro instanceof Error
              ? estadoAtual.erro.message
              : 'Falha ao carregar o produto.'}
        </p>
      )}

      {estadoAtual.situacao === 'pronto' && (
        <FormularioCadastro key={id ?? 'novo'} id={id} formularioInicial={estadoAtual.formulario} />
      )}
    </main>
  )
}

type ErrosPorCampo = Record<string, string[]>

function FormularioCadastro({ id, formularioInicial }: { id: string | undefined; formularioInicial: FormularioProduto }) {
  const { requisitarAutenticado } = useSessao()
  const navegar = useNavigate()
  const [formulario, setFormulario] = useState(formularioInicial)
  const [enviando, setEnviando] = useState(false)
  const [errosPorCampo, setErrosPorCampo] = useState<ErrosPorCampo>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)

  function alterar<Campo extends keyof FormularioProduto>(campo: Campo, valor: FormularioProduto[Campo]) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    setEnviando(true)
    setErrosPorCampo({})
    setErroGeral(null)

    try {
      if (id === undefined) {
        const produto = await criarProduto(requisitarAutenticado, montarCorpoNovoProduto(formulario))
        navegar('/produtos', { state: { aviso: `Produto ${produto.nome} cadastrado (#${produto.id}).` } })
      } else {
        await atualizarProduto(requisitarAutenticado, Number(id), montarCorpoAtualizacaoProduto(formulario))
        navegar('/produtos', { state: { aviso: `Produto #${id} atualizado.` } })
      }
    } catch (erro) {
      if (erro instanceof ErroApi && erro.detalhe.tipo === 'validacao') {
        setErrosPorCampo(erro.detalhe.errosPorCampo)
      }

      // 403 (Funcionário), 404 e 409 (troca de tipo de produto no cardápio) vêm só com mensagem.
      setErroGeral(erro instanceof Error ? erro.message : 'Falha ao gravar o produto.')
      setEnviando(false)
    }
  }

  const errosForaDosCampos = Object.entries(errosPorCampo)
    .filter(([campo]) => !(CAMPOS_PRODUTO as readonly string[]).includes(campo))
    .flatMap(([, mensagens]) => mensagens)

  function propsDoCampo(campo: Exclude<keyof FormularioProduto, 'ativo'>) {
    const temErro = (errosPorCampo[campo]?.length ?? 0) > 0

    return {
      id: `produto-${campo}`,
      value: formulario[campo],
      'aria-invalid': temErro,
      'aria-describedby': temErro ? `erro-${campo}` : undefined,
    }
  }

  return (
    // noValidate: obrigatórios, faixa de preço e tipo são validados pela API.
    <form onSubmit={enviar} noValidate>
      <div className="campo">
        <label htmlFor="produto-nome">Nome</label>
        <input {...propsDoCampo('nome')} onChange={(evento) => alterar('nome', evento.target.value)} />
        <MensagensCampo id="erro-nome" mensagens={errosPorCampo.nome} />
      </div>

      <div className="campo">
        <label htmlFor="produto-tipo">Tipo</label>
        <select {...propsDoCampo('tipo')} onChange={(evento) => alterar('tipo', evento.target.value)}>
          <option value="">Selecione...</option>
          {Object.entries(NOME_TIPO_PRODUTO).map(([valor, nome]) => (
            <option key={valor} value={valor}>
              {nome}
            </option>
          ))}
        </select>
        <MensagensCampo id="erro-tipo" mensagens={errosPorCampo.tipo} />
      </div>

      <div className="campo">
        <label htmlFor="produto-preco">Preço (R$)</label>
        <input
          {...propsDoCampo('preco')}
          inputMode="decimal"
          placeholder="0,00"
          onChange={(evento) => alterar('preco', evento.target.value)}
        />
        <MensagensCampo id="erro-preco" mensagens={errosPorCampo.preco} />
      </div>

      <div className="campo">
        <label htmlFor="produto-descricao">Descrição (opcional)</label>
        <textarea
          {...propsDoCampo('descricao')}
          rows={3}
          onChange={(evento) => alterar('descricao', evento.target.value)}
        />
        <MensagensCampo id="erro-descricao" mensagens={errosPorCampo.descricao} />
      </div>

      {id !== undefined && (
        <div className="campo">
          <label>
            <input
              type="checkbox"
              checked={formulario.ativo}
              onChange={(evento) => alterar('ativo', evento.target.checked)}
            />{' '}
            Ativo (inativo deixa de ser vendido)
          </label>
          <MensagensCampo id="erro-ativo" mensagens={errosPorCampo.ativo} />
        </div>
      )}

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
        {enviando ? 'Gravando...' : id === undefined ? 'Cadastrar produto' : 'Salvar alterações'}
      </button>
    </form>
  )
}
