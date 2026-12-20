import type { CorpoAtualizacaoProduto, CorpoNovoProduto, Produto } from './api'

/** O que está digitado na tela; a validação (obrigatórios, faixa de preço, tipo) é da API. */
export interface FormularioProduto {
  nome: string
  descricao: string
  preco: string
  tipo: string
  ativo: boolean
}

export const CAMPOS_PRODUTO = ['nome', 'descricao', 'preco', 'tipo', 'ativo'] as const

export const FORMULARIO_PRODUTO_VAZIO: FormularioProduto = {
  nome: '',
  descricao: '',
  preco: '',
  tipo: '',
  ativo: true,
}

/** Preenche a edição com o preço no formato brasileiro (vírgula decimal). */
export function preencherFormulario(produto: Produto): FormularioProduto {
  return {
    nome: produto.nome,
    descricao: produto.descricao ?? '',
    preco: produto.preco.toFixed(2).replace('.', ','),
    tipo: String(produto.tipo),
    ativo: produto.ativo,
  }
}

/**
 * Lê o preço digitado como no Brasil (`12,50`, `1.234,56`) ou com ponto (`12.50`).
 * O que não for número vira `0`, que a API recusa com a mensagem da faixa de preço,
 * em vez de um erro de conversão do JSON.
 */
export function lerPreco(texto: string): number {
  const limpo = texto.trim().replace(/^R\$\s*/, '')
  const comPontoDecimal = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo
  const preco = limpo === '' ? Number.NaN : Number(comPontoDecimal)

  return Number.isFinite(preco) ? preco : 0
}

/** Descrição em branco vai como `null` (opcional); tipo não escolhido vai como `0`. */
export function montarCorpoNovoProduto(formulario: FormularioProduto): CorpoNovoProduto {
  return {
    nome: formulario.nome,
    descricao: formulario.descricao.trim() === '' ? null : formulario.descricao,
    preco: lerPreco(formulario.preco),
    tipo: Number(formulario.tipo) || 0,
  }
}

export function montarCorpoAtualizacaoProduto(formulario: FormularioProduto): CorpoAtualizacaoProduto {
  return { ...montarCorpoNovoProduto(formulario), ativo: formulario.ativo }
}
