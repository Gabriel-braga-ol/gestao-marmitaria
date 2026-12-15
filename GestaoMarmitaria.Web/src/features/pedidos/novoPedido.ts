import type { ItemCardapio } from '../cardapio/api'
import { TipoProduto, type Produto } from '../produtos/api'
import { TipoEntrega, type CorpoNovoPedido } from './api'

export interface OpcaoItem {
  produtoId: number
  nome: string
  preco: number
  tipo: TipoProduto
}

/**
 * Produtos que a tela oferece: marmitas disponíveis no cardápio do dia e bebidas
 * ativas. É só o que mostrar; ao criar, a API confere de novo `Ativo` e a
 * disponibilidade e recusa o pedido inteiro se algum item falhar.
 */
export function montarOpcoesDeItens(cardapio: ItemCardapio[], produtos: Produto[]): OpcaoItem[] {
  const marmitas = cardapio
    .filter((item) => item.disponivel)
    .map((item) => ({
      produtoId: item.produtoId,
      nome: item.nomeProduto,
      preco: item.preco,
      tipo: TipoProduto.Marmita,
    }))

  const bebidas = produtos
    .filter((produto) => produto.tipo === TipoProduto.Bebida && produto.ativo)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .map((produto) => ({
      produtoId: produto.id,
      nome: produto.nome,
      preco: produto.preco,
      tipo: TipoProduto.Bebida,
    }))

  return [...marmitas, ...bebidas]
}

/** Campos como texto, do jeito que estão no formulário; a quantidade é por produto. */
export interface FormularioPedido {
  clienteId: string
  tipoEntrega: TipoEntrega
  enderecoEntrega: string
  observacoes: string
  quantidades: Record<number, string>
}


/**
 * Monta o corpo do `POST /api/pedidos`. Quantidade vazia ou zero deixa o produto
 * de fora; o resto (cliente ausente, quantidade acima do limite, pedido sem
 * itens, entrega sem endereço) vai como está, para a API responder por campo.
 */
export function montarCorpoPedido(formulario: FormularioPedido): CorpoNovoPedido {
  const itens = Object.entries(formulario.quantidades)
    .filter(([, quantidade]) => quantidade.trim() !== '' && Number(quantidade) !== 0)
    .map(([produtoId, quantidade]) => ({
      produtoId: Number(produtoId),
      quantidade: Number(quantidade),
    }))

  const ehEntrega = formulario.tipoEntrega === TipoEntrega.Entrega

  return {
    clienteId: Number(formulario.clienteId) || 0,
    tipoEntrega: formulario.tipoEntrega,
    // Retirada não tem endereço: a regra de negócio guarda nulo nesse caso.
    enderecoEntrega: ehEntrega ? textoOuNulo(formulario.enderecoEntrega) : null,
    observacoes: textoOuNulo(formulario.observacoes),
    itens,
  }
}

export interface ErrosSeparados {
  porProduto: Record<number, string[]>
  demais: Record<string, string[]>
}

/**
 * A API aponta o erro de um item pela posição no corpo (`itens[2].quantidade`);
 * aqui ele volta para o produto daquela posição, que é onde a tela o mostra.
 */
export function separarErrosDosItens(
  errosPorCampo: Record<string, string[]>,
  itensEnviados: CorpoNovoPedido['itens'],
): ErrosSeparados {
  const porProduto: Record<number, string[]> = {}
  const demais: Record<string, string[]> = {}

  for (const [campo, mensagens] of Object.entries(errosPorCampo)) {
    const posicao = /^itens\[(\d+)\]/.exec(campo)
    const produtoId = posicao ? itensEnviados[Number(posicao[1])]?.produtoId : undefined

    if (produtoId === undefined) {
      demais[campo] = [...(demais[campo] ?? []), ...mensagens]
    } else {
      porProduto[produtoId] = [...(porProduto[produtoId] ?? []), ...mensagens]
    }
  }

  return { porProduto, demais }
}

function textoOuNulo(texto: string): string | null {
  const limpo = texto.trim()
  return limpo === '' ? null : limpo
}
