import { describe, expect, it } from 'vitest'
import { interpretarErro } from '../../compartilhado/http'
import { descreverErroLogin } from './erroLogin'

describe('descreverErroLogin', () => {
  it('mostra os erros das Data Annotations embaixo de cada campo', () => {
    const erro = interpretarErro(
      400,
      { errors: { Email: ['O e-mail é obrigatório.', 'O e-mail informado é inválido.'], Senha: ['A senha é obrigatória.'] } },
      null,
    )

    expect(descreverErroLogin(erro)).toEqual({
      geral: null,
      email: 'O e-mail é obrigatório. O e-mail informado é inválido.',
      senha: 'A senha é obrigatória.',
    })
  })

  it('usa o aviso geral quando os erros não são de campos do formulário', () => {
    const erro = interpretarErro(400, { errors: { dto: ['The dto field is required.'] } }, null)

    expect(descreverErroLogin(erro)).toEqual({
      geral: 'Verifique os dados informados.',
      email: null,
      senha: null,
    })
  })

  it('mostra a mensagem única de credenciais inválidas', () => {
    const erro = interpretarErro(400, { mensagem: 'E-mail ou senha inválidos.' }, null)

    expect(descreverErroLogin(erro).geral).toBe('E-mail ou senha inválidos.')
  })

  it('inclui o tempo de espera do 429', () => {
    const erro = interpretarErro(
      429,
      { mensagem: 'Muitas tentativas de login. Tente novamente mais tarde.' },
      '60',
    )

    expect(descreverErroLogin(erro).geral).toBe(
      'Muitas tentativas de login. Tente novamente mais tarde. Aguarde 60 s.',
    )
  })

  it('trata erro que não veio da API', () => {
    expect(descreverErroLogin(new Error('x')).geral).toBe('Erro inesperado ao entrar. Tente novamente.')
  })
})
