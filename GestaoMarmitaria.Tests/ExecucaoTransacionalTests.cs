using GestaoMarmitaria.Api.Infra.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace GestaoMarmitaria.Tests;

public class ExecucaoTransacionalTests
{
    private const string Conflito = "conflito";

    private static DbUpdateException CriarFalhaDeSerializacao()
    {
        return new DbUpdateException(
            "erro simulado",
            new PostgresException(
                "erro simulado",
                "ERROR",
                "ERROR",
                PostgresErrorCodes.SerializationFailure));
    }

    [Fact]
    public async Task RepetirEmConflitoAsync_SucessoNaPrimeiraTentativa_NaoRepete()
    {
        var tentativas = 0;

        var resultado = await ExecucaoTransacional.RepetirEmConflitoAsync(
            _ =>
            {
                tentativas++;
                return Task.FromResult("ok");
            },
            () => Conflito,
            maximoTentativas: 3);

        Assert.Equal("ok", resultado);
        Assert.Equal(1, tentativas);
    }

    [Fact]
    public async Task RepetirEmConflitoAsync_ConflitoSeguidoDeSucesso_DevolveResultadoDaNovaTentativa()
    {
        var resultado = await ExecucaoTransacional.RepetirEmConflitoAsync(
            tentativa => tentativa < 3
                ? throw CriarFalhaDeSerializacao()
                : Task.FromResult($"ok na tentativa {tentativa}"),
            () => Conflito,
            maximoTentativas: 3);

        Assert.Equal("ok na tentativa 3", resultado);
    }

    [Theory]
    [InlineData(1)]
    [InlineData(3)]
    public async Task RepetirEmConflitoAsync_ConflitoEmTodasAsTentativas_DevolveResultadoDeConflito(
        int maximoTentativas)
    {
        var tentativas = 0;

        var resultado = await ExecucaoTransacional.RepetirEmConflitoAsync<string>(
            _ =>
            {
                tentativas++;
                throw CriarFalhaDeSerializacao();
            },
            () => Conflito,
            maximoTentativas);

        Assert.Equal(Conflito, resultado);
        Assert.Equal(maximoTentativas, tentativas);
    }

    [Fact]
    public async Task RepetirEmConflitoAsync_OutraFalha_PropagaSemRepetir()
    {
        var tentativas = 0;

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            ExecucaoTransacional.RepetirEmConflitoAsync<string>(
                _ =>
                {
                    tentativas++;
                    throw new InvalidOperationException("falha qualquer");
                },
                () => Conflito,
                maximoTentativas: 3));

        Assert.Equal(1, tentativas);
    }

    [Fact]
    public async Task RepetirEmConflitoAsync_MaximoMenorQueUm_LancaExcecao()
    {
        await Assert.ThrowsAsync<ArgumentOutOfRangeException>(() =>
            ExecucaoTransacional.RepetirEmConflitoAsync(
                _ => Task.FromResult("ok"),
                () => Conflito,
                maximoTentativas: 0));
    }
}
