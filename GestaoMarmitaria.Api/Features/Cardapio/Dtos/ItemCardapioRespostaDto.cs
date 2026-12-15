using GestaoMarmitaria.Api.Models;

namespace GestaoMarmitaria.Api.Features.Cardapio
{
    public class ItemCardapioRespostaDto
    {
        public int Id { get; init; }
        public DateOnly Data { get; init; }
        public int ProdutoId { get; init; }
        public required string NomeProduto { get; init; }
        public decimal Preco { get; init; }
        public bool Disponivel { get; init; }

        // O produto vem separado do item porque, na criação, ele foi lido sem
        // rastreamento e não pode ser ligado à navegação (o EF tentaria inseri-lo).
        public static ItemCardapioRespostaDto Criar(ItemCardapio item, Produto produto)
        {
            return new ItemCardapioRespostaDto
            {
                Id = item.Id,
                Data = item.Data,
                ProdutoId = item.ProdutoId,
                NomeProduto = produto.Nome,
                Preco = produto.Preco,
                Disponivel = item.Disponivel
            };
        }
    }
}