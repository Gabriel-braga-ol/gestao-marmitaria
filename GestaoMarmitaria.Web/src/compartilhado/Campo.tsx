import type { ReactNode } from 'react'
import { MensagensCampo } from './MensagensCampo'

interface PropsCampo {
  id: string
  idErro?: string
  rotulo: ReactNode
  erros?: string[]
  children: ReactNode
}

/** Rótulo, controle e mensagens de validação do mesmo campo. */
export function Campo({ id, idErro = `erro-${id}`, rotulo, erros, children }: PropsCampo) {
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      {children}
      <MensagensCampo id={idErro} mensagens={erros} />
    </div>
  )
}
