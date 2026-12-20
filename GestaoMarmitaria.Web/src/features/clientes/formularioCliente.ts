import { formatarTelefone } from '../../compartilhado/formatacao'
import type { Cliente, CorpoCliente } from './api'

/** O que está digitado na tela; a validação (obrigatórios, telefone, limites) é da API. */
export interface FormularioCliente {
  nome: string
  telefone: string
  endereco: string
}

export const CAMPOS_CLIENTE = ['nome', 'telefone', 'endereco'] as const

export const FORMULARIO_CLIENTE_VAZIO: FormularioCliente = { nome: '', telefone: '', endereco: '' }

/** Preenche a edição com o telefone mascarado, formato que a API também aceita. */
export function preencherFormulario(cliente: Cliente): FormularioCliente {
  return {
    nome: cliente.nome,
    telefone: formatarTelefone(cliente.telefone),
    endereco: cliente.endereco ?? '',
  }
}

/** Endereço em branco vai como `null` (opcional); nome e telefone vão como digitados. */
export function montarCorpoCliente(formulario: FormularioCliente): CorpoCliente {
  return {
    nome: formulario.nome,
    telefone: formulario.telefone,
    endereco: formulario.endereco.trim() === '' ? null : formulario.endereco,
  }
}
