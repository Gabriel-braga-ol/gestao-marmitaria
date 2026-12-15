import { ErroApi } from '../../compartilhado/http'

export interface ErroLogin {
  geral: string | null
  email: string | null
  senha: string | null
}

/** Traduz a falha do login para o que o formulário mostra em cada lugar. */
export function descreverErroLogin(erro: unknown): ErroLogin {
  if (!(erro instanceof ErroApi)) {
    return { geral: 'Erro inesperado ao entrar. Tente novamente.', email: null, senha: null }
  }

  const { detalhe } = erro

  if (detalhe.tipo === 'validacao') {
    const email = detalhe.errosPorCampo.email?.join(' ') ?? null
    const senha = detalhe.errosPorCampo.senha?.join(' ') ?? null

    // Erros de chaves que não são campos do formulário (ex.: `dto`) vão para o aviso geral.
    const geral = email === null && senha === null ? erro.message : null

    return { geral, email, senha }
  }

  if (detalhe.tipo === 'limiteExcedido' && detalhe.tentarNovamenteEmSegundos !== null) {
    return {
      geral: `${erro.message} Aguarde ${detalhe.tentarNovamenteEmSegundos} s.`,
      email: null,
      senha: null,
    }
  }

  return { geral: erro.message, email: null, senha: null }
}
