using GestaoMarmitaria.Api.Infra.Regras;
using Xunit;

namespace GestaoMarmitaria.Tests;

public class PeriodoBrasiliaTests
{
    [Fact]
    public void InicioUtc_ConverteOInicioDoDiaDeBrasilia()
    {
        Assert.Equal(
            new DateTime(2026, 11, 12, 3, 0, 0, DateTimeKind.Utc),
            PeriodoBrasilia.InicioUtc(new DateOnly(2026, 11, 12)));
    }

    [Fact]
    public void FimUtcExclusivo_UsaOInicioDoDiaSeguinte()
    {
        Assert.Equal(
            new DateTime(2026, 11, 13, 3, 0, 0, DateTimeKind.Utc),
            PeriodoBrasilia.FimUtcExclusivo(new DateOnly(2026, 11, 12)));
    }

    [Fact]
    public void DataFinalForaDoLimite_RecusaSomenteAUltimaDataRepresentavel()
    {
        Assert.True(PeriodoBrasilia.DataFinalForaDoLimite(DateOnly.MaxValue));
        Assert.False(PeriodoBrasilia.DataFinalForaDoLimite(DateOnly.MaxValue.AddDays(-1)));
        Assert.False(PeriodoBrasilia.DataFinalForaDoLimite(null));
    }

    [Fact]
    public void ValidarOrdem_RetornaErroNosDoisCampos_QuandoOPeriodoEstaInvertido()
    {
        var erros = PeriodoBrasilia.ValidarOrdem(
            new DateOnly(2026, 11, 13),
            new DateOnly(2026, 11, 12),
            "DataInicial",
            "DataFinal").ToList();

        var erro = Assert.Single(erros);
        Assert.Equal(PeriodoBrasilia.MensagemPeriodoInvertido, erro.ErrorMessage);
        Assert.Equal(new[] { "DataInicial", "DataFinal" }, erro.MemberNames);
    }

    [Theory]
    [InlineData(true, true)]
    [InlineData(true, false)]
    [InlineData(false, true)]
    [InlineData(false, false)]
    public void ValidarOrdem_NaoRetornaErro_QuandoOPeriodoNaoEstaInvertido(
        bool informaDataInicial,
        bool informaDataFinal)
    {
        DateOnly? dataInicial = informaDataInicial ? new DateOnly(2026, 11, 12) : null;
        DateOnly? dataFinal = informaDataFinal ? new DateOnly(2026, 11, 12) : null;

        Assert.Empty(PeriodoBrasilia.ValidarOrdem(dataInicial, dataFinal, "DataInicial", "DataFinal"));
    }
}
