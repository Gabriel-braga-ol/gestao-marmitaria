using GestaoMarmitaria.Api.Infra.Regras;
using System.ComponentModel.DataAnnotations;

namespace GestaoMarmitaria.Api.Features.Relatorios;

public class ConsultarRelatorioFinanceiroDto : IValidatableObject
{
    [Required(ErrorMessage = "A data inicial é obrigatória.")]
    public DateOnly? DataInicial { get; set; }

    [Required(ErrorMessage = "A data final é obrigatória.")]
    public DateOnly? DataFinal { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        return PeriodoBrasilia.ValidarOrdem(
            DataInicial,
            DataFinal,
            nameof(DataInicial),
            nameof(DataFinal));
    }
}
