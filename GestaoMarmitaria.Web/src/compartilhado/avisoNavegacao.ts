/**
 * Um formulário volta para a lista com `navigate(rota, { state: { aviso } })`;
 * a lista lê o aviso do `state` da navegação, que pode vir com qualquer formato.
 */
export function lerAviso(estado: unknown): string | null {
  if (typeof estado === 'object' && estado !== null && 'aviso' in estado) {
    const { aviso } = estado as { aviso: unknown }
    if (typeof aviso === 'string') return aviso
  }

  return null
}
