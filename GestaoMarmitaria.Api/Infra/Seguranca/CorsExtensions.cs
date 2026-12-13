using GestaoMarmitaria.Api.Infra.Configurations;

namespace GestaoMarmitaria.Api.Infra.Seguranca;

public static class CorsExtensions
{
    public const string PoliticaFrontend = "frontend";

    public static IServiceCollection AdicionarCorsFrontend(
        this IServiceCollection services,
        CorsSettings corsSettings)
    {
        services.AddCors(options =>
        {
            // Sem AllowCredentials: o token vai no cabeçalho Authorization, não em cookie.
            options.AddPolicy(PoliticaFrontend, politica => politica
                .WithOrigins(corsSettings.OrigensPermitidas)
                .WithMethods("GET", "POST", "PUT", "PATCH", "DELETE")
                .WithHeaders("Authorization", "Content-Type")
                // Location (CreatedAtAction) e Retry-After (429 do login) ficam
                // invisíveis ao JavaScript se não forem expostos.
                .WithExposedHeaders("Location", "Retry-After"));
        });

        return services;
    }
}
