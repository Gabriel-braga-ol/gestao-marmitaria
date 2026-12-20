import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ErroApi } from '../../compartilhado/http'
import { MensagensCampo } from '../../compartilhado/MensagensCampo'
import { useSessao } from '../autenticacao/sessaoContexto'
import { atualizarCliente, criarCliente, obterCliente } from './api'
import {
  CAMPOS_CLIENTE,
  FORMULARIO_CLIENTE_VAZIO,
  montarCorpoCliente,
  preencherFormulario,
  type FormularioCliente,
} from './formularioCliente'

type Carregamento =
  | { situacao: 'carregando' }
  | { situacao: 'pronto'; formulario: FormularioCliente }
  | { situacao: 'erro'; erro: unknown }

/** `/clientes/novo` cadastra; `/clientes/:id/editar` carrega o cliente e o atualiza (só Admin). */
export function ClienteFormularioPage() {
  const { id } = useParams()
  const { requisitarAutenticado } = useSessao()
  const [carregamento, setCarregamento] = useState<{ id: string; valor: Carregamento } | null>(null)

  useEffect(() => {
    if (id === undefined) return

    const controle = new AbortController()

    obterCliente(requisitarAutenticado, id, controle.signal)
      .then((cliente) => setCarregamento({ id, valor: { situacao: 'pronto', formulario: preencherFormulario(cliente) } }))
      .catch((erro: unknown) => {
        if (controle.signal.aborted) return
        setCarregamento({ id, valor: { situacao: 'erro', erro } })
      })

    return () => controle.abort()
  }, [id, requisitarAutenticado])

  const estadoAtual: Carregamento =
    id === undefined
      ? { situacao: 'pronto', formulario: FORMULARIO_CLIENTE_VAZIO }
      : carregamento?.id === id
        ? carregamento.valor
        : { situacao: 'carregando' }

  return (
    <main>
      <p>
        <Link to="/clientes">← Voltar para a lista</Link>
      </p>
      <h1>{id === undefined ? 'Novo cliente' : `Editar cliente #${id}`}</h1>

      {estadoAtual.situacao === 'carregando' && <p role="status">Carregando cliente...</p>}

      {estadoAtual.situacao === 'erro' && (
        <p role="alert" className="erro">
          {estadoAtual.erro instanceof ErroApi && estadoAtual.erro.detalhe.tipo === 'naoEncontrado'
            ? 'Cliente não encontrado.'
            : estadoAtual.erro instanceof Error
              ? estadoAtual.erro.message
              : 'Falha ao carregar o cliente.'}
        </p>
      )}

      {estadoAtual.situacao === 'pronto' && (
        <FormularioCadastro key={id ?? 'novo'} id={id} formularioInicial={estadoAtual.formulario} />
      )}
    </main>
  )
}

type ErrosPorCampo = Record<string, string[]>

function FormularioCadastro({ id, formularioInicial }: { id: string | undefined; formularioInicial: FormularioCliente }) {
  const { requisitarAutenticado } = useSessao()
  const navegar = useNavigate()
  const [formulario, setFormulario] = useState(formularioInicial)
  const [enviando, setEnviando] = useState(false)
  const [errosPorCampo, setErrosPorCampo] = useState<ErrosPorCampo>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)

  function alterar(campo: keyof FormularioCliente, valor: string) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    const corpo = montarCorpoCliente(formulario)
    setEnviando(true)
    setErrosPorCampo({})
    setErroGeral(null)

    try {
      if (id === undefined) {
        const cliente = await criarCliente(requisitarAutenticado, corpo)
        navegar('/clientes', { state: { aviso: `Cliente ${cliente.nome} cadastrado (#${cliente.id}).` } })
      } else {
        await atualizarCliente(requisitarAutenticado, Number(id), corpo)
        navegar('/clientes', { state: { aviso: `Cliente #${id} atualizado.` } })
      }
    } catch (erro) {
      if (erro instanceof ErroApi && erro.detalhe.tipo === 'validacao') {
        setErrosPorCampo(erro.detalhe.errosPorCampo)
      }

      // 403 (edição por Funcionário), 404 e erros de validação ganham a mensagem geral.
      setErroGeral(erro instanceof Error ? erro.message : 'Falha ao gravar o cliente.')
      setEnviando(false)
    }
  }

  const errosForaDosCampos = Object.entries(errosPorCampo)
    .filter(([campo]) => !(CAMPOS_CLIENTE as readonly string[]).includes(campo))
    .flatMap(([, mensagens]) => mensagens)

  function propsDoCampo(campo: keyof FormularioCliente) {
    const temErro = (errosPorCampo[campo]?.length ?? 0) > 0

    return {
      id: `cliente-${campo}`,
      value: formulario[campo],
      'aria-invalid': temErro,
      'aria-describedby': temErro ? `erro-${campo}` : undefined,
    }
  }

  return (
    // noValidate: obrigatórios, formato do telefone e limites são validados pela API.
    <form onSubmit={enviar} noValidate>
      <div className="campo">
        <label htmlFor="cliente-nome">Nome</label>
        <input {...propsDoCampo('nome')} onChange={(evento) => alterar('nome', evento.target.value)} />
        <MensagensCampo id="erro-nome" mensagens={errosPorCampo.nome} />
      </div>

      <div className="campo">
        <label htmlFor="cliente-telefone">Telefone (com DDD)</label>
        <input
          {...propsDoCampo('telefone')}
          type="tel"
          placeholder="(21) 99999-9999"
          onChange={(evento) => alterar('telefone', evento.target.value)}
        />
        <MensagensCampo id="erro-telefone" mensagens={errosPorCampo.telefone} />
      </div>

      <div className="campo">
        <label htmlFor="cliente-endereco">Endereço (opcional)</label>
        <textarea {...propsDoCampo('endereco')} rows={2} onChange={(evento) => alterar('endereco', evento.target.value)} />
        <MensagensCampo id="erro-endereco" mensagens={errosPorCampo.endereco} />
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
        {enviando ? 'Gravando...' : id === undefined ? 'Cadastrar cliente' : 'Salvar alterações'}
      </button>
    </form>
  )
}
