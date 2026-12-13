namespace GestaoMarmitaria.Api.Infra.Configurations;

public class CorsSettings
{
    public string[] OrigensPermitidas { get; set; } = [];

    public void Validar()
    {
        if (OrigensPermitidas is null)
        {
            throw new InvalidOperationException("Configure Cors:OrigensPermitidas como uma lista.");
        }

        foreach (var origem in OrigensPermitidas)
        {
            if (!EhOrigemValida(origem))
            {
                throw new InvalidOperationException(
                    $"Cors:OrigensPermitidas contém a origem inválida '{origem}'. " +
                    "Use esquema, host e porta, como http://localhost:5173, sem '*', caminho ou barra final.");
            }
        }
    }

    private static bool EhOrigemValida(string? origem)
    {
        if (string.IsNullOrWhiteSpace(origem) ||
            !Uri.TryCreate(origem, UriKind.Absolute, out var uri))
        {
            return false;
        }

        var esquemaPermitido = uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps;

        // O navegador envia a Origin sem caminho nem barra final, e o CORS compara
        // a string exata: "http://localhost:5173/" nunca casaria com a requisição.
        var somenteOrigem = string.Equals(
            origem,
            uri.GetLeftPart(UriPartial.Authority),
            StringComparison.OrdinalIgnoreCase);

        return esquemaPermitido && somenteOrigem;
    }
}
