using GestaoMarmitaria.Api.Enums;
using GestaoMarmitaria.Api.Models;
using System.Linq.Expressions;

namespace GestaoMarmitaria.Api.Features.Pagamentos;

public static class RegrasReembolso
{
    // Expressão (e não método) para o EF traduzir a regra em SQL; a listagem de
    // pedidos e o relatório financeiro precisam concordar sobre o que é pendente.
    public static Expression<Func<Pedido, bool>> PedidoComReembolsoPendente { get; } =
        p => p.Status == StatusPedido.Cancelado
            && p.Pagamento != null
            && p.Pagamento.Reembolso == null;

    // Derivada da regra acima para que o complemento nunca divirja dela. A negação é
    // segura em SQL: os operandos são comparações não nulas, sem lógica de três valores.
    public static Expression<Func<Pedido, bool>> PedidoSemReembolsoPendente { get; } =
        Expression.Lambda<Func<Pedido, bool>>(
            Expression.Not(PedidoComReembolsoPendente.Body),
            PedidoComReembolsoPendente.Parameters);
}
