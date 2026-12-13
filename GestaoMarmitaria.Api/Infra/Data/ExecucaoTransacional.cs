using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace GestaoMarmitaria.Api.Infra.Data;

public static class ExecucaoTransacional
{
    public const int TentativasPadrao = 3;

    private const int EsperaMaximaPorTentativaEmMs = 50;

    /// <summary>
    /// Abre uma transação Serializable, executa a operação e, se o banco acusar
    /// conflito de serialização (40001), repete tudo em uma transação nova até
    /// <paramref name="maximoTentativas"/>. Esgotadas as tentativas, devolve o
    /// resultado de <paramref name="aoConflitar"/>. A operação decide quando confirmar.
    /// </summary>
    public static Task<T> ExecutarSerializavelAsync<T>(
        AppDbContext context,
        Func<IDbContextTransaction, Task<T>> operacao,
        Func<T> aoConflitar,
        CancellationToken cancellationToken = default,
        int maximoTentativas = TentativasPadrao)
    {
        return RepetirEmConflitoAsync(
            tentativa => ExecutarTentativaAsync(context, operacao, tentativa, cancellationToken),
            aoConflitar,
            maximoTentativas,
            cancellationToken);
    }

    /// <summary>
    /// Repete a tentativa enquanto ela falhar por conflito de serialização,
    /// com uma espera curta e aleatória entre as tentativas.
    /// </summary>
    public static async Task<T> RepetirEmConflitoAsync<T>(
        Func<int, Task<T>> executarTentativa,
        Func<T> aoConflitar,
        int maximoTentativas,
        CancellationToken cancellationToken = default)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(maximoTentativas, 1);

        for (var tentativa = 1; ; tentativa++)
        {
            try
            {
                return await executarTentativa(tentativa);
            }
            catch (Exception ex) when (FalhasBanco.EhFalhaDeSerializacao(ex))
            {
                if (tentativa >= maximoTentativas)
                {
                    return aoConflitar();
                }
            }

            // O 40001 do PostgreSQL pode ser falso positivo (bloqueios de predicado
            // por página), e transações que colidiram tendem a colidir de novo se
            // recomeçarem juntas: a espera aleatória as desencontra.
            await Task.Delay(
                Random.Shared.Next(1, EsperaMaximaPorTentativaEmMs * tentativa),
                cancellationToken);
        }
    }

    private static async Task<T> ExecutarTentativaAsync<T>(
        AppDbContext context,
        Func<IDbContextTransaction, Task<T>> operacao,
        int tentativa,
        CancellationToken cancellationToken)
    {
        if (tentativa > 1)
        {
            // Entidades rastreadas pela tentativa revertida não existem no banco:
            // a nova tentativa precisa recarregar tudo dentro da nova transação.
            context.ChangeTracker.Clear();
        }

        await using var transacao = await context.Database
            .BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);

        return await operacao(transacao);
    }
}
