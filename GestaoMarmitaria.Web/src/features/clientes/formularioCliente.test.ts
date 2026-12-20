import { describe, expect, it } from 'vitest'
import { montarCorpoCliente, preencherFormulario } from './formularioCliente'

describe('preencherFormulario', () => {
  it('mascara o telefone e troca endereço nulo por vazio', () => {
    const formulario = preencherFormulario({ id: 1, nome: 'Ana', telefone: '21999998888', endereco: null })

    expect(formulario).toEqual({ nome: 'Ana', telefone: '(21) 99999-8888', endereco: '' })
  })
})

describe('montarCorpoCliente', () => {
  it('manda endereço em branco como nulo', () => {
    const corpo = montarCorpoCliente({ nome: 'Ana', telefone: '21 99999-8888', endereco: '   ' })

    expect(corpo.endereco).toBeNull()
  })

  it('repassa nome e telefone como digitados, para a API validar', () => {
    const corpo = montarCorpoCliente({ nome: '', telefone: '123', endereco: 'Rua A, 10' })

    expect(corpo).toEqual({ nome: '', telefone: '123', endereco: 'Rua A, 10' })
  })
})
