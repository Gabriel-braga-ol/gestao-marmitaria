import type { ReactNode } from 'react'

interface PropsTituloComAcao {
  titulo: string
  children?: ReactNode
}

/** Título da página com a ação principal à direita (ex.: "+ Novo cliente"). */
export function TituloComAcao({ titulo, children }: PropsTituloComAcao) {
  return (
    <div className="titulo-com-acao">
      <h1>{titulo}</h1>
      {children}
    </div>
  )
}
