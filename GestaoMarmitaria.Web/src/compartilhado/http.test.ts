import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ErroApi,
  interpretarErro,
  lerRetryAfter,
  normalizarCampo,
  requisitar,
} from './http'

// Corpos copiados de respostas reais da API (POST /api/autenticacao/login).
const corpoDataAnnotations = {
  type: 'https://tools.ietf.org/html/rfc9110#section-15.5.1',
  title: 'One or more validation errors occurred.',
  status: 400,
  errors: {
    Email: ['O e-mail é obrigatório.', 'O e-mail informado é inválido.'],
    Senha: ['A senha é obrigatória.'],
  },
  traceId: '00-abc-def-00',
}

const corpoLimiteExcedido = {
  mensagem: 'Muitas tentativas de login. Tente novamente mais tarde.',
}

describe('interpretarErro', () => {
  it('converte o 400 das Data Annotations em erros por campo', () => {
    const erro = interpretarErro(400, corpoDataAnnotations, null)

    expect(erro.detalhe).toEqual({
      tipo: 'validacao',
      status: 400,
      errosPorCampo: {
        email: ['O e-mail é obrigatório.', 'O e-mail informado é inválido.'],
        senha: ['A senha é obrigatória.'],
      },
    })
    expect(erro.message).toBe('Verifique os dados informados.')
  })

  it('soma no mesmo campo as chaves em PascalCase e em caminho JSON', () => {
    const erro = interpretarErro(
      400,
      { errors: { Email: ['Obrigatório.'], '$.email': ['JSON inválido.'] } },
      null,
    )

    expect(erro.detalhe).toMatchObject({
      tipo: 'validacao',
      errosPorCampo: { email: ['Obrigatório.', 'JSON inválido.'] },
    })
  })

  it('trata o 400 manual com mensagem como regra de negócio', () => {
    const erro = interpretarErro(400, { mensagem: 'E-mail ou senha inválidos.' }, null)

    expect(erro.detalhe).toEqual({ tipo: 'regraDeNegocio', status: 400 })
    expect(erro.message).toBe('E-mail ou senha inválidos.')
  })

  it('usa a mensagem do servidor no 409', () => {
    const erro = interpretarErro(409, { mensagem: 'O pedido já possui pagamento registrado.' }, null)

    expect(erro.detalhe).toEqual({ tipo: 'conflito', status: 409 })
    expect(erro.message).toBe('O pedido já possui pagamento registrado.')
  })

  it('lê o Retry-After e a mensagem do 429', () => {
    const erro = interpretarErro(429, corpoLimiteExcedido, '60')

    expect(erro.detalhe).toEqual({
      tipo: 'limiteExcedido',
      status: 429,
      tentarNovamenteEmSegundos: 60,
    })
    expect(erro.message).toBe(corpoLimiteExcedido.mensagem)
  })

  it.each([
    [401, 'naoAutenticado'],
    [403, 'semPermissao'],
    [404, 'naoEncontrado'],
    [500, 'inesperado'],
  ] as const)('classifica o status %i sem corpo como %s', (status, tipo) => {
    const erro = interpretarErro(status, undefined, null)

    expect(erro.detalhe).toEqual({ tipo, status })
    expect(erro.message).not.toBe('')
  })

  it('usa uma mensagem padrão quando o corpo não traz mensagem', () => {
    expect(interpretarErro(409, undefined, null).message).not.toBe('')
    expect(interpretarErro(400, 'texto qualquer', null).detalhe.tipo).toBe('regraDeNegocio')
  })
})

describe('normalizarCampo', () => {
  it.each([
    ['Email', 'email'],
    ['$.email', 'email'],
    ['Itens[0].ProdutoId', 'itens[0].produtoId'],
    ['$.itens[0].produtoId', 'itens[0].produtoId'],
    ['dataInicial', 'dataInicial'],
  ])('%s vira %s', (chave, esperado) => {
    expect(normalizarCampo(chave)).toBe(esperado)
  })
})

describe('lerRetryAfter', () => {
  const agora = new Date('2026-12-15T12:00:00Z')

  it('lê segundos', () => {
    expect(lerRetryAfter('60', agora)).toBe(60)
  })

  it('converte data HTTP em segundos a partir de agora', () => {
    expect(lerRetryAfter('Tue, 15 Dec 2026 12:00:30 GMT', agora)).toBe(30)
  })

  it('não devolve tempo negativo para data passada', () => {
    expect(lerRetryAfter('Tue, 15 Dec 2026 11:00:00 GMT', agora)).toBe(0)
  })

  it.each([null, '', 'amanhã'])('devolve null para %j', (valor) => {
    expect(lerRetryAfter(valor, agora)).toBeNull()
  })
})

describe('requisitar', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function simularFetch(resposta: Response | Error) {
    const fetchSimulado = vi.fn(async () => {
      if (resposta instanceof Error) throw resposta
      return resposta
    })

    vi.stubGlobal('fetch', fetchSimulado)

    return fetchSimulado
  }

  function chamadaFeita(fetchSimulado: ReturnType<typeof simularFetch>) {
    const [url, init] = fetchSimulado.mock.calls[0] as unknown as [string, RequestInit]

    return { url, init, cabecalhos: new Headers(init.headers) }
  }

  it('envia token, corpo JSON e método, e devolve o corpo da resposta', async () => {
    const fetchSimulado = simularFetch(Response.json({ id: 7 }, { status: 201 }))

    const resultado = await requisitar<{ id: number }>('/api/clientes', {
      metodo: 'POST',
      corpo: { nome: 'Ana' },
      token: 'abc',
    })

    const { url, init, cabecalhos } = chamadaFeita(fetchSimulado)

    expect(resultado).toEqual({ id: 7 })
    expect(url).toBe('http://api.teste/api/clientes')
    expect(init.method).toBe('POST')
    expect(init.body).toBe('{"nome":"Ana"}')
    expect(cabecalhos.get('Authorization')).toBe('Bearer abc')
    expect(cabecalhos.get('Content-Type')).toBe('application/json')
  })

  it('não envia Authorization nem Content-Type quando não há token nem corpo', async () => {
    const fetchSimulado = simularFetch(Response.json([]))

    await requisitar('/api/status')

    const { init, cabecalhos } = chamadaFeita(fetchSimulado)

    expect(init.method).toBe('GET')
    expect(init.body).toBeUndefined()
    expect(cabecalhos.has('Authorization')).toBe(false)
    expect(cabecalhos.has('Content-Type')).toBe(false)
  })

  it('omite da query os filtros nulos ou indefinidos', async () => {
    const fetchSimulado = simularFetch(Response.json({ itens: [] }))

    await requisitar('/api/pedidos', {
      consulta: { pagina: 2, pago: false, status: null, clienteId: undefined, dataInicial: '2026-12-01' },
    })

    expect(chamadaFeita(fetchSimulado).url).toBe(
      'http://api.teste/api/pedidos?pagina=2&pago=false&dataInicial=2026-12-01',
    )
  })

  it('devolve undefined no 204', async () => {
    simularFetch(new Response(null, { status: 204 }))

    await expect(requisitar('/api/pedidos/1/status', { metodo: 'PATCH', corpo: {} })).resolves.toBeUndefined()
  })

  it('lança ErroApi com o detalhe interpretado quando a resposta é de erro', async () => {
    simularFetch(
      Response.json(corpoLimiteExcedido, { status: 429, headers: { 'Retry-After': '60' } }),
    )

    await expect(requisitar('/api/autenticacao/login', { metodo: 'POST', corpo: {} })).rejects.toMatchObject({
      detalhe: { tipo: 'limiteExcedido', tentarNovamenteEmSegundos: 60 },
      message: corpoLimiteExcedido.mensagem,
    })
  })

  it('lê o 401 sem corpo', async () => {
    simularFetch(new Response(null, { status: 401 }))

    await expect(requisitar('/api/pedidos')).rejects.toMatchObject({
      detalhe: { tipo: 'naoAutenticado', status: 401 },
    })
  })

  it('transforma falha de rede (ou CORS) em semConexao', async () => {
    simularFetch(new TypeError('Failed to fetch'))

    const erro = await requisitar('/api/status').catch((motivo: unknown) => motivo)

    expect(erro).toBeInstanceOf(ErroApi)
    expect((erro as ErroApi).detalhe).toEqual({ tipo: 'semConexao' })
  })

  it('repassa o cancelamento sem transformar em ErroApi', async () => {
    simularFetch(new DOMException('cancelado', 'AbortError'))

    const erro = await requisitar('/api/status').catch((motivo: unknown) => motivo)

    expect(erro).not.toBeInstanceOf(ErroApi)
    expect((erro as DOMException).name).toBe('AbortError')
  })
})
