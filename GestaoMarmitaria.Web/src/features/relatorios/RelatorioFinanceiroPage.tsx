import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { hojeEmBrasilia } from '../../compartilhado/datas'
import { formatarData, formatarMoeda } from '../../compartilhado/formatacao'
import { ErroApi } from '../../compartilhado/http'
import { MensagensCampo } from '../../compartilhado/MensagensCampo'
import { useSessao } from '../autenticacao/sessaoContexto'
import { NOME_FORMA_PAGAMENTO } from '../pedidos/api'
import { obterRelatorioFinanceiro, type RelatorioFinanceiro } from './api'
import { CAMPOS_PERIODO, lerPeriodo, type PeriodoRelatorio } from './periodoRelatorio'

type Resultado = { situacao: 'pronto'; relatorio: RelatorioFinanceiro } | { situacao: 'erro'; erro: unknown }

type ErrosPorCampo = Record<string, string[]>

/** Só Admin: o link fica escondido para o Funcionário, e a API responde 403 se ele abrir a URL. */
export function RelatorioFinanceiroPage() {
  const { requisitarAutenticado } = useSessao()
  const [parametros, setParametros] = useSearchParams()
  const periodo = lerPeriodo(parametros, hojeEmBrasilia())
  const chave = `${periodo.dataInicial}|${periodo.dataFinal}`

  // O resultado guarda o período que o gerou: enquanto o da URL for outro, está
  // carregando, e o relatório anterior continua na tela para não piscar.
  const [resultado, setResultado] = useState<{ chave: string; valor: Resultado } | null>(null)
  const carregando = resultado?.chave !== chave

  useEffect(() => {
    const controle = new AbortController()
    const [dataInicial, dataFinal] = chave.split('|')

    obterRelatorioFinanceiro(requisitarAutenticado, { dataInicial, dataFinal }, controle.signal)
      .then((relatorio) => setResultado({ chave, valor: { situacao: 'pronto', relatorio } }))
      .catch((erro: unknown) => {
        if (controle.signal.aborted) return
        setResultado({ chave, valor: { situacao: 'erro', erro } })
      })

    return () => controle.abort()
  }, [chave, requisitarAutenticado])

  const erroAtual = !carregando && resultado?.valor.situacao === 'erro' ? resultado.valor.erro : null
  const errosPorCampo: ErrosPorCampo =
    erroAtual instanceof ErroApi && erroAtual.detalhe.tipo === 'validacao' ? erroAtual.detalhe.errosPorCampo : {}

  return (
    <main className="largo">
      <h1>Relatório financeiro</h1>

      <FormularioPeriodo
        key={chave}
        periodoInicial={periodo}
        errosPorCampo={errosPorCampo}
        aoConsultar={(novo) => setParametros({ dataInicial: novo.dataInicial, dataFinal: novo.dataFinal })}
      />

      {carregando && <p role="status">Carregando relatório...</p>}

      {erroAtual !== null && <MensagemErro erro={erroAtual} errosPorCampo={errosPorCampo} />}

      {resultado?.valor.situacao === 'pronto' && (
        <Relatorio relatorio={resultado.valor.relatorio} desatualizado={carregando} />
      )}
    </main>
  )
}

interface PropsFormulario {
  periodoInicial: PeriodoRelatorio
  errosPorCampo: ErrosPorCampo
  aoConsultar: (periodo: PeriodoRelatorio) => void
}

function FormularioPeriodo({ periodoInicial, errosPorCampo, aoConsultar }: PropsFormulario) {
  const [periodo, setPeriodo] = useState(periodoInicial)

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    aoConsultar(periodo)
  }

  function propsDoCampo(campo: keyof PeriodoRelatorio) {
    const temErro = (errosPorCampo[campo]?.length ?? 0) > 0

    return {
      id: `relatorio-${campo}`,
      type: 'date',
      value: periodo[campo],
      'aria-invalid': temErro,
      'aria-describedby': temErro ? `erro-${campo}` : undefined,
      onChange: (evento: { target: { value: string } }) =>
        setPeriodo((atual) => ({ ...atual, [campo]: evento.target.value })),
    }
  }

  return (
    // noValidate: datas obrigatórias e período invertido são validados pela API.
    <form className="filtros" onSubmit={enviar} noValidate>
      <div className="campo">
        <label htmlFor="relatorio-dataInicial">Pedidos criados de</label>
        <input {...propsDoCampo('dataInicial')} />
        <MensagensCampo id="erro-dataInicial" mensagens={errosPorCampo.dataInicial} />
      </div>

      <div className="campo">
        <label htmlFor="relatorio-dataFinal">até (inclusive)</label>
        <input {...propsDoCampo('dataFinal')} />
        <MensagensCampo id="erro-dataFinal" mensagens={errosPorCampo.dataFinal} />
      </div>

      <div className="acoes">
        <button type="submit">Consultar</button>
      </div>
    </form>
  )
}

function MensagemErro({ erro, errosPorCampo }: { erro: unknown; errosPorCampo: ErrosPorCampo }) {
  // Erros das datas já aparecem junto a cada campo; aqui ficam a mensagem geral
  // (403, 400 com `mensagem`, como dataFinal=9999-12-31) e os de outros campos.
  const errosForaDoFormulario = Object.entries(errosPorCampo)
    .filter(([campo]) => !(CAMPOS_PERIODO as readonly string[]).includes(campo))
    .flatMap(([, mensagens]) => mensagens)

  return (
    <div role="alert" className="erro">
      <p>{erro instanceof Error ? erro.message : 'Falha ao consultar o relatório.'}</p>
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

function Relatorio({ relatorio, desatualizado }: { relatorio: RelatorioFinanceiro; desatualizado: boolean }) {
  return (
    <div aria-busy={desatualizado} className={desatualizado ? 'desatualizada' : undefined}>
      <h2>
        {formatarData(relatorio.dataInicial)} a {formatarData(relatorio.dataFinal)}
      </h2>

      <dl className="resumo">
        <dt>Pedidos no período</dt>
        <dd>{relatorio.totalPedidos}</dd>
        <dt>Pedidos pagos</dt>
        <dd>{relatorio.pedidosPagos}</dd>
        <dt>Pedidos reembolsados</dt>
        <dd>{relatorio.pedidosReembolsados}</dd>
        <dt>Total pago</dt>
        <dd>{formatarMoeda(relatorio.totalPago)}</dd>
        <dt>Total reembolsado</dt>
        <dd>{formatarMoeda(relatorio.totalReembolsado)}</dd>
        <dt>Reembolso pendente</dt>
        <dd>{formatarMoeda(relatorio.totalReembolsoPendente)}</dd>
        <dt>Total líquido (pago − reembolsado)</dt>
        <dd>
          <strong>{formatarMoeda(relatorio.totalLiquido)}</strong>
        </dd>
      </dl>

      <h2>Por forma de pagamento</h2>
      {relatorio.porFormaPagamento.length === 0 ? (
        <p>Nenhum pagamento no período.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th scope="col">Forma</th>
              <th scope="col" className="numero">
                Pagamentos
              </th>
              <th scope="col" className="numero">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {relatorio.porFormaPagamento.map((resumo) => (
              <tr key={resumo.formaPagamento}>
                <td>{NOME_FORMA_PAGAMENTO[resumo.formaPagamento] ?? resumo.formaPagamento}</td>
                <td className="numero">{resumo.quantidade}</td>
                <td className="numero">{formatarMoeda(resumo.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
