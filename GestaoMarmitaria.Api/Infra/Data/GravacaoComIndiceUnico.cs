using Microsoft.EntityFrameworkCore;

namespace GestaoMarmitaria.Api.Infra.Data;

public static class GravacaoComIndiceUnico
{
    /// <summary>
    /// Salva e devolve <c>false</c> se o índice informado for violado. A checagem
    /// prévia de cada serviço responde rápido, mas dois requests simultâneos podem
    /// passar por ela: só o índice único decide a corrida. Qualquer outra falha do
    /// banco continua propagando, para não virar um 409 indevido.
    /// </summary>
    public static async Task<bool> SalvarRespeitandoIndiceUnicoAsync(
        this DbContext context,
        string nomeIndice,
        CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveChangesAsync(cancellationToken);

            return true;
        }
        catch (DbUpdateException ex) when (
            FalhasBanco.EhViolacaoDeIndiceUnico(ex, nomeIndice))
        {
            return false;
        }
    }
}
