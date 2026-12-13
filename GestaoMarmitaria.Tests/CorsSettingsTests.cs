using GestaoMarmitaria.Api.Infra.Configurations;

namespace GestaoMarmitaria.Tests;

public class CorsSettingsTests
{
    [Fact]
    public void Validar_ConfiguracaoPadrao_NaoDeveLancarExcecao()
    {
        new CorsSettings().Validar();
    }

    [Theory]
    [InlineData("http://localhost:5173")]
    [InlineData("https://marmitaria.exemplo.com")]
    public void Validar_OrigemValida_NaoDeveLancarExcecao(string origem)
    {
        new CorsSettings { OrigensPermitidas = [origem] }.Validar();
    }

    [Theory]
    [InlineData("*")]
    [InlineData("")]
    [InlineData("localhost:5173")]
    [InlineData("ftp://localhost:5173")]
    [InlineData("http://localhost:5173/")]
    [InlineData("http://localhost:5173/app")]
    public void Validar_OrigemInvalida_DeveLancarExcecao(string origem)
    {
        var settings = new CorsSettings { OrigensPermitidas = [origem] };

        var excecao = Assert.Throws<InvalidOperationException>(() => settings.Validar());

        Assert.Contains("Cors:OrigensPermitidas", excecao.Message);
    }
}
