import { describe, expect, it } from 'vitest'
import { lerAviso } from './avisoNavegacao'

describe('lerAviso', () => {
  it('lê o aviso de texto do state', () => {
    expect(lerAviso({ aviso: 'Cliente cadastrado.' })).toBe('Cliente cadastrado.')
  })

  it('ignora state ausente ou com outro formato', () => {
    expect(lerAviso(null)).toBeNull()
    expect(lerAviso({ aviso: 1 })).toBeNull()
    expect(lerAviso('aviso')).toBeNull()
  })
})
