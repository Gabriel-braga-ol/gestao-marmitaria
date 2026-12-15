using System.ComponentModel.DataAnnotations;
using GestaoMarmitaria.Api.Enums;
using GestaoMarmitaria.Api.Features.Compartilhado;
using GestaoMarmitaria.Api.Infra.Regras;

namespace GestaoMarmitaria.Api.Features.Pedidos
{
    public class ConsultarPedidosDto : PaginacaoDto, IValidatableObject
    {
        [EnumDataType(typeof(StatusPedido), ErrorMessage = "O status informado é inválido.")]
        public StatusPedido? Status { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "O ID do cliente deve ser maior que zero.")]
        public int? ClienteId { get; set; }

        public DateOnly? DataInicial { get; set; }
        public DateOnly? DataFinal { get; set; }
        public bool? Pago { get; set; }
        public bool? ReembolsoPendente { get; set; }

        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            return PeriodoBrasilia.ValidarOrdem(
                DataInicial,
                DataFinal,
                nameof(DataInicial),
                nameof(DataFinal));
        }
    }
}
