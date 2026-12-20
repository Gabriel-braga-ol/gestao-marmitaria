/** Mensagens de validação da API junto ao campo (ligue o `id` ao `aria-describedby`). */
export function MensagensCampo({ id, mensagens }: { id: string; mensagens: string[] | undefined }) {
  if (!mensagens?.length) return null

  return (
    <small id={id} className="erro">
      {mensagens.join(' ')}
    </small>
  )
}
