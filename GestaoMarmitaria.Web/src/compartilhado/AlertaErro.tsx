interface PropsAlertaErro {
  mensagem: string
  detalhes?: readonly string[]
}

/** Mensagem de erro do formulário ou da consulta, com erros de campos fora dele. */
export function AlertaErro({ mensagem, detalhes }: PropsAlertaErro) {
  return (
    <div role="alert" className="erro">
      <p>{mensagem}</p>
      {detalhes && detalhes.length > 0 && (
        <ul>
          {detalhes.map((texto) => (
            <li key={texto}>{texto}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
