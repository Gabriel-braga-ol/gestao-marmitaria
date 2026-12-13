using GestaoMarmitaria.Api.Features.Autenticacao;
using GestaoMarmitaria.Api.Features.Cardapio;
using GestaoMarmitaria.Api.Features.Pagamentos;
using GestaoMarmitaria.Api.Features.Pedidos;
using GestaoMarmitaria.Api.Features.Relatorios;
using GestaoMarmitaria.Api.Infra.Configurations;
using GestaoMarmitaria.Api.Infra.Data;
using GestaoMarmitaria.Api.Infra.Seguranca;
using GestaoMarmitaria.Api.Infra.Services;
using GestaoMarmitaria.Api.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

var jwtSettingsSection = builder.Configuration.GetSection("Jwt");
builder.Services.Configure<JwtSettings>(jwtSettingsSection);

var jwtSettings = jwtSettingsSection.Get<JwtSettings>()
    ?? throw new InvalidOperationException("A seção Jwt não foi configurada.");

jwtSettings.Validar();

var rateLimitingSettings = builder.Configuration
    .GetSection("RateLimiting")
    .Get<RateLimitingSettings>() ?? new RateLimitingSettings();

rateLimitingSettings.Validar();

var limpezaRefreshTokensSettings = builder.Configuration
    .GetSection("LimpezaRefreshTokens")
    .Get<LimpezaRefreshTokensSettings>() ?? new LimpezaRefreshTokensSettings();

limpezaRefreshTokensSettings.Validar();

var corsSettings = builder.Configuration
    .GetSection("Cors")
    .Get<CorsSettings>() ?? new CorsSettings();

corsSettings.Validar();

builder.Services.AddControllers();
builder.Services.AddOpenApi();

builder.Services.Configure<LimpezaRefreshTokensSettings>(
    builder.Configuration.GetSection("LimpezaRefreshTokens"));

builder.Services.AddOptions<EntregaSettings>()
    .Bind(builder.Configuration.GetSection("Entrega"))
    .Validate(
        settings => settings.Taxa is >= EntregaSettings.TaxaMinima,
        "Configure Entrega:Taxa com um valor maior ou igual a zero.")
    .ValidateOnStart();

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<IPasswordHasher<Usuario>, PasswordHasher<Usuario>>();

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy(
        Politicas.SomenteAdmin,
        politica => politica.RequireRole(Papeis.Admin));
});

builder.Services.AdicionarRateLimitingLogin(builder.Configuration);
builder.Services.AdicionarCorsFrontend(corsSettings);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddScoped<ITokenService, TokenService>();
builder.Services.AddScoped<IRefreshTokenService, RefreshTokenService>();
builder.Services.AddScoped<ILimpezaRefreshTokensService, LimpezaRefreshTokensService>();
builder.Services.AddScoped<ICardapioService, CardapioService>();
builder.Services.AddScoped<IPedidoService, PedidoService>();
builder.Services.AddScoped<IPagamentoService, PagamentoService>();
builder.Services.AddScoped<IRelatorioFinanceiroService, RelatorioFinanceiroService>();
builder.Services.AddScoped<ISessaoService, SessaoService>();
builder.Services.AddHostedService<LimpezaRefreshTokensHostedService>();

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.ChaveSecreta)),
        ValidateIssuer = true,
        ValidIssuer = jwtSettings.Emissor,
        ValidateAudience = true,
        ValidAudience = jwtSettings.Audiencia,
        ValidateLifetime = true,
        // Sem tolerância: o token expira exatamente no exp, como a sessão curta exige.
        ClockSkew = TimeSpan.Zero
    };
});

var app = builder.Build();

if (!EF.IsDesignTime)
{
    await AdminInicialSeeder.ExecutarAsync(
        app.Services,
        app.Configuration,
        app.Logger,
        app.Lifetime.ApplicationStopping);
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}
else
{
    // Fora de Development a API exige HTTPS. Atrás de proxy reverso, configure
    // ForwardedHeaders (X-Forwarded-Proto/X-Forwarded-For) no deploy.
    app.UseHsts();
    app.UseHttpsRedirection();
}

// Antes da autenticação, para o preflight (OPTIONS sem token) não receber 401;
// antes do rate limiter, para o 429 do login chegar legível ao navegador.
app.UseCors(CorsExtensions.PoliticaFrontend);

app.UseRateLimiter();

app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();

app.Run();

// Necessário para os testes de integração com WebApplicationFactory<Program>.
public partial class Program { }
