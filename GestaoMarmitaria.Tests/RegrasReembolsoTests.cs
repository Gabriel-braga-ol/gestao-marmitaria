using GestaoMarmitaria.Api.Enums;
using GestaoMarmitaria.Api.Features.Pagamentos;
using GestaoMarmitaria.Api.Models;
using Xunit;

namespace GestaoMarmitaria.Tests;

public class RegrasReembolsoTests
{
    private static readonly Func<Pedido, bool> ComReembolsoPendente =
        RegrasReembolso.PedidoComReembolsoPendente.Compile();

    private static readonly Func<Pedido, bool> SemReembolsoPendente =
        RegrasReembolso.PedidoSemReembolsoPendente.Compile();

    [Fact]
    public void PedidoCanceladoPagoSemReembolso_DeveEstarPendente()
    {
        var pedido = CriarPedido(StatusPedido.Cancelado, possuiPagamento: true, possuiReembolso: false);

        Assert.True(ComReembolsoPendente(pedido));
        Assert.False(SemReembolsoPendente(pedido));
    }

    [Fact]
    public void PedidoCanceladoPagoComReembolso_NaoDeveEstarPendente()
    {
        var pedido = CriarPedido(StatusPedido.Cancelado, possuiPagamento: true, possuiReembolso: true);

        Assert.False(ComReembolsoPendente(pedido));
        Assert.True(SemReembolsoPendente(pedido));
    }

    [Fact]
    public void PedidoCanceladoSemPagamento_NaoDeveEstarPendente()
    {
        var pedido = CriarPedido(StatusPedido.Cancelado, possuiPagamento: false, possuiReembolso: false);

        Assert.False(ComReembolsoPendente(pedido));
        Assert.True(SemReembolsoPendente(pedido));
    }

    [Theory]
    [InlineData(StatusPedido.Novo)]
    [InlineData(StatusPedido.EmPreparo)]
    [InlineData(StatusPedido.Pronto)]
    [InlineData(StatusPedido.SaiuParaEntrega)]
    [InlineData(StatusPedido.Entregue)]
    public void PedidoPagoNaoCancelado_NaoDeveEstarPendente(StatusPedido status)
    {
        var pedido = CriarPedido(status, possuiPagamento: true, possuiReembolso: false);

        Assert.False(ComReembolsoPendente(pedido));
        Assert.True(SemReembolsoPendente(pedido));
    }

    private static Pedido CriarPedido(
        StatusPedido status,
        bool possuiPagamento,
        bool possuiReembolso)
    {
        var pagamento = possuiPagamento
            ? new Pagamento { Reembolso = possuiReembolso ? new Reembolso() : null }
            : null;

        return new Pedido { Status = status, Pagamento = pagamento };
    }
}
