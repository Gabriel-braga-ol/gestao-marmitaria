using System.Net;
using System.Net.Http.Json;

namespace GestaoMarmitaria.Tests.IntegrationTests;

public class CorsIntegrationTests : IntegracaoTesteBase
{
    private const string OrigemNaoPermitida = "http://intruso.test";

    public CorsIntegrationTests(ApiIntegrationFixture fixture) : base(fixture)
    {
    }

    [Fact]
    public async Task Preflight_de_origem_permitida_retorna_204_com_cabecalhos_cors()
    {
        var resposta = await Client.SendAsync(
            CriarPreflight(ApiIntegrationFixture.OrigemFrontend));

        Assert.Equal(HttpStatusCode.NoContent, resposta.StatusCode);
        Assert.Equal(ApiIntegrationFixture.OrigemFrontend, OrigemPermitida(resposta));
        Assert.Contains(
            "authorization",
            resposta.Headers.GetValues("Access-Control-Allow-Headers").Single(),
            StringComparison.OrdinalIgnoreCase);
        Assert.False(resposta.Headers.Contains("Access-Control-Allow-Credentials"));
    }

    [Fact]
    public async Task Preflight_de_origem_nao_permitida_nao_libera_cors()
    {
        var resposta = await Client.SendAsync(CriarPreflight(OrigemNaoPermitida));

        Assert.Null(OrigemPermitida(resposta));
    }

    [Fact]
    public async Task Requisicao_sem_token_de_origem_permitida_retorna_401_com_cors()
    {
        using var requisicao = new HttpRequestMessage(HttpMethod.Get, "/api/pedidos");
        requisicao.Headers.Add("Origin", ApiIntegrationFixture.OrigemFrontend);

        var resposta = await Client.SendAsync(requisicao);

        Assert.Equal(HttpStatusCode.Unauthorized, resposta.StatusCode);
        Assert.Equal(ApiIntegrationFixture.OrigemFrontend, OrigemPermitida(resposta));
    }

    [Fact]
    public async Task Login_bloqueado_por_rate_limiting_retorna_429_com_cors_e_retry_after_exposto()
    {
        using var factory = Fixture.CriarFactoryComLimiteDeLogin(limiteTentativas: 1);
        using var cliente = factory.CreateClient();

        await EnviarLoginInvalidoAsync(cliente);
        var resposta = await EnviarLoginInvalidoAsync(cliente);

        Assert.Equal(HttpStatusCode.TooManyRequests, resposta.StatusCode);
        Assert.Equal(ApiIntegrationFixture.OrigemFrontend, OrigemPermitida(resposta));
        Assert.Contains(
            "Retry-After",
            resposta.Headers.GetValues("Access-Control-Expose-Headers").Single(),
            StringComparison.OrdinalIgnoreCase);
    }

    private static HttpRequestMessage CriarPreflight(string origem)
    {
        var requisicao = new HttpRequestMessage(HttpMethod.Options, "/api/pedidos");
        requisicao.Headers.Add("Origin", origem);
        requisicao.Headers.Add("Access-Control-Request-Method", "GET");
        requisicao.Headers.Add("Access-Control-Request-Headers", "authorization");

        return requisicao;
    }

    private static async Task<HttpResponseMessage> EnviarLoginInvalidoAsync(HttpClient cliente)
    {
        using var requisicao = new HttpRequestMessage(HttpMethod.Post, "/api/autenticacao/login")
        {
            Content = JsonContent.Create(new
            {
                email = "cors.inexistente@marmitaria.test",
                senha = "SenhaErrada123!"
            })
        };
        requisicao.Headers.Add("Origin", ApiIntegrationFixture.OrigemFrontend);

        return await cliente.SendAsync(requisicao);
    }

    private static string? OrigemPermitida(HttpResponseMessage resposta)
    {
        return resposta.Headers.TryGetValues("Access-Control-Allow-Origin", out var valores)
            ? valores.Single()
            : null;
    }
}
