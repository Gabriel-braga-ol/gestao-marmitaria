using System.ComponentModel.DataAnnotations;

namespace GestaoMarmitaria.Api.Infra.Regras;

/// <summary>
/// Recorte de consultas por dias de Brasília: o cliente informa datas inclusivas,
/// e o banco compara instantes UTC com início inclusivo e fim exclusivo.
/// </summary>
public static class PeriodoBrasilia
{
    public const string MensagemDataFinalForaDoLimite =
        "A data final deve ser anterior a 31/12/9999.";

    public const string MensagemPeriodoInvertido =
        "A data inicial não pode ser posterior à data final.";

    // O fim exclusivo é o dia seguinte; para a última data representável ele não
    // existe, então essa data é recusada antes de qualquer conversão.
    public static bool DataFinalForaDoLimite(DateOnly? dataFinal)
    {
        return dataFinal == DateOnly.MaxValue;
    }

    public static DateTime InicioUtc(DateOnly dataInicial)
    {
        return FusoBrasilia.ParaUtc(dataInicial);
    }

    // A data final é inclusiva para o cliente, mas o filtro SQL é exclusivo:
    // soma-se um dia inteiro para abranger tudo que foi criado nessa data.
    public static DateTime FimUtcExclusivo(DateOnly dataFinal)
    {
        return FusoBrasilia.ParaUtc(dataFinal.AddDays(1));
    }

    public static IEnumerable<ValidationResult> ValidarOrdem(
        DateOnly? dataInicial,
        DateOnly? dataFinal,
        string nomeDataInicial,
        string nomeDataFinal)
    {
        if (dataInicial.HasValue && dataFinal.HasValue && dataInicial.Value > dataFinal.Value)
        {
            yield return new ValidationResult(
                MensagemPeriodoInvertido,
                new[] { nomeDataInicial, nomeDataFinal });
        }
    }
}
