# Gestão Marmitaria

[![CI](https://github.com/Gabriel-braga-ol/gestao-marmitaria/actions/workflows/ci.yml/badge.svg)](https://github.com/Gabriel-braga-ol/gestao-marmitaria/actions/workflows/ci.yml)

API REST para organizar produtos, cardápio diário, clientes, pedidos, pagamentos e reembolsos de uma marmitaria, da criação à entrega ou retirada.
Projeto de portfólio em desenvolvimento incremental. Backend funcional com autenticação JWT e perfis (Admin e Funcionário); frontend React/TypeScript (`GestaoMarmitaria.Web/`) com login, pedidos (lista, detalhe, criação, status, pagamento e reembolso), clientes, produtos, cardápio do dia e relatório financeiro.

## Tecnologias

C# · .NET 10 · ASP.NET Core Web API · EF Core 10 · Npgsql · PostgreSQL 18 · JWT Bearer · `PasswordHasher` (Identity) · xUnit · Git.
Frontend: React · TypeScript · Vite · React Router · Vitest · oxlint (Node.js 24).
Apoio: Visual Studio, pgAdmin e requisições em arquivo `.http`.

## Funcionalidades

- CRUD de produtos (marmita ou bebida) e clientes, com validações e telefone normalizado.
- Cardápio diário por data, com disponibilidade; marmitas só são vendidas se estiverem disponíveis no cardápio de hoje (Brasília).
- Pedidos de entrega ou retirada com itens, preço histórico, total e taxa configurável; listagem filtrada e paginada.
- Fluxo de status, cancelamento, pagamento integral e reembolso integral, ambos registrados manualmente.
- Relatório financeiro por período (só Admin) com totais pagos, reembolsados, pendentes e quebra por forma de pagamento.
- Proteções: exclusão de cliente ou produto vinculado bloqueada; `tipo` de produto no cardápio não muda; criação de pedido em transação Serializable.
- Login JWT, cadastro de usuários só pelo Admin e permissões por perfil.

## Como rodar

**Pré-requisitos:** SDK .NET 10, PostgreSQL, Git e `dotnet-ef` compatível com o EF Core 10. Crie o banco `gestao_marmitaria_db` (sem dados iniciais).

```bash
git clone https://github.com/Gabriel-braga-ol/gestao-marmitaria.git
cd gestao-marmitaria/GestaoMarmitaria.Api
dotnet restore
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=gestao_marmitaria_db;Username=[USUARIO];Password=[SENHA]"
dotnet user-secrets set "Jwt:ChaveSecreta" "[CHAVE_LONGA_E_ALEATORIA]"
dotnet user-secrets set "AdminInicial:Nome" "Administrador"
dotnet user-secrets set "AdminInicial:Email" "admin@marmitaria.com"
dotnet user-secrets set "AdminInicial:Senha" "[SENHA_DO_ADMIN]"
```

O `appsettings.json` já traz `Entrega:Taxa` (5.00), `RateLimiting:Login` (5 tentativas por IP a cada 60 segundos), `LimpezaRefreshTokens` (a cada 24 horas, retenção de 30 dias), a seção `Jwt` (emissor `GestaoMarmitariaApi`, audiência `GestaoMarmitariaApp`, access token de 15 minutos, refresh de 7 dias e chave vazia), `AllowedHosts` restrito a `localhost;127.0.0.1` e `AdminInicial` vazio. A API recusa subir se `Jwt:ChaveSecreta` tiver menos de 32 caracteres, se `Jwt:ExpiracaoEmMinutos` ficar fora de 5 a 60, se `Jwt:ExpiracaoRefreshEmDias` ficar fora de 1 a 90, se `LimpezaRefreshTokens:IntervaloEmHoras`/`RetencaoEmDias` ficarem fora de 1–168 e 1–365 ou se `Entrega:Taxa` for negativa. O seed `AdminInicial` é opcional: com os três valores vazios, ele não executa; configuração parcial ou inválida falha na subida com mensagem clara. Use User Secrets ou variável de ambiente e nunca versione credenciais.

No PowerShell, na pasta da API:

```powershell
$env:ASPNETCORE_ENVIRONMENT = "Development"
dotnet ef database update
dotnet run --launch-profile http
```

- A API sobe em `http://localhost:5149`; o OpenAPI fica em `/openapi/v1.json` (sem Swagger UI). Teste pelo `GestaoMarmitaria.Api.http`; veja abaixo como obter os tokens sem versionar credenciais.
- Em **Development** a API sobe em HTTP e não redireciona (o `307` fazia o cliente descartar o `Authorization`, resultando em `401`). Fora de Development, `UseHsts` e `UseHttpsRedirection` são ativados. `AllowedHosts` no `appsettings.json` é `localhost;127.0.0.1` e deve ser configurado para o domínio real no deploy; em Development, `appsettings.Development.json` mantém `AllowedHosts: "*"`.
- Como `registrar` exige Admin, o primeiro Admin é criado pelo seed `AdminInicial` (User Secrets), executado na subida somente quando ainda não existe nenhum usuário Admin. O seed não sobrescreve usuário existente; se o e-mail já estiver cadastrado, ele apenas registra um aviso.
- Fluxo inicial: login, cliente, produtos ativos (`tipo` 1 = Marmita, 2 = Bebida) e, para vender marmita, inclusão no cardápio de hoje. Bebidas ativas dispensam o cardápio.

### Frontend

Com a API rodando, em outro terminal:

```bash
cd GestaoMarmitaria.Web
npm install
npm run dev     # http://localhost:5173
```

- A porta 5173 é fixa (`strictPort`): é a origem liberada no CORS de Development. Se estiver ocupada, o Vite falha em vez de subir em outra porta recusada pela API.
- A URL da API vem de `VITE_API_URL`. Em desenvolvimento, `GestaoMarmitaria.Web/.env.development` aponta para `http://localhost:5149`. O `npm run build` roda em modo production, que **não** lê esse arquivo: defina a variável (`VITE_API_URL=https://api.exemplo.com npm run build`) ou o build falha de propósito, em vez de gerar uma página em branco.
- Chamadas à API passam por `requisitar` (`src/compartilhado/http.ts`): envia o token como `Authorization: Bearer`, omite da query os filtros nulos e transforma cada erro num `ErroApi` com `message` pronta para o usuário e um `detalhe.tipo`: `validacao` (400 com `errors`, chaves normalizadas para o nome do campo, como `Email`/`$.email` → `email`), `regraDeNegocio` (400 com `mensagem`), `naoAutenticado` (401), `semPermissao` (403), `naoEncontrado` (404), `conflito` (409 com `mensagem`), `limiteExcedido` (429, com `tentarNovamenteEmSegundos` do `Retry-After`), `inesperado` e `semConexao` (API fora do ar ou CORS recusado, que o navegador não diferencia).
- **Login e sessão** (`src/features/autenticacao/`): `/login` envia e-mail e senha e mostra os erros da API por campo (400 com `errors`), a mensagem única de credenciais inválidas e o tempo de espera do `429`. As demais rotas ficam atrás de `RotaProtegida`, que manda para o login e volta ao destino depois (só caminhos internos). A página inicial mostra e-mail e perfil, confirma que a API aceita o token e tem o botão **Sair** (`POST /api/autenticacao/logout`, que revoga os refresh do usuário em todos os dispositivos).
- **Onde ficam os tokens:** o access token fica só em memória; o refresh fica no `localStorage` (`gestaoMarmitaria.sessao`) para a sessão sobreviver a um recarregamento, que a restaura por `POST /api/autenticacao/renovar`. Guardar o refresh no navegador o expõe a XSS; a rotação e a revogação da família no reuso limitam o estrago. O refresh expirado é descartado sem chamar a API; um `401` na renovação apaga o guardado, e falhas transitórias (rede, `409`) o mantêm para a próxima tentativa.
- **Sem reuso do refresh:** como o backend revoga a família quando o mesmo refresh é usado duas vezes, a renovação é *single-flight* (chamadas simultâneas na aba, como as do StrictMode, compartilham uma requisição) e serializada entre abas pela Web Locks API, relendo o refresh dentro da trava para usar o que outra aba acabou de gravar.
- **Renovação automática:** as telas chamam a API por `requisitarAutenticado` (exposto por `useSessao()`), que põe o access token da sessão e, num `401`, renova pelo `renovarSessao` e repete a chamada **uma vez**; se a repetição também der `401`, o erro sobe, sem laço. Se outra chamada já trocou o token enquanto esta estava no ar, ela repete com o token atual sem renovar de novo. Sem sessão a renovar (refresh ausente, expirado ou revogado), a sessão local é encerrada e o login mostra "Sua sessão expirou"; falha transitória na renovação mantém a sessão. Além disso, o `SessaoProvider` renova sozinho um minuto antes do `expiraEm` (com piso de um minuto, para um relógio adiantado não gerar renovações em sequência); com a aba em segundo plano, o navegador pode atrasar esse timer, e o `401` cobre o atraso. Uma renovação que termina depois do **Sair** não reabre a sessão.
- **Layout e pedidos:** as telas com sessão compartilham um cabeçalho (`src/features/layout/`) com navegação (Início, Pedidos), usuário logado e **Sair**. Em `/pedidos` (`src/features/pedidos/`), a lista vem do `GET /api/pedidos`, do mais recente ao mais antigo, com nome do cliente, data em horário de Brasília, tipo, status e total em reais (o total vem da API, sem recálculo). Os filtros (status, cliente por ID, período de criação, pagamento e reembolso pendente) e a página ficam na URL, então F5 e voltar/avançar preservam a busca; filtrar volta à página 1. A tela não valida os filtros: os erros da API aparecem junto ao campo (período invertido, por exemplo) ou como mensagem geral (`dataFinal=9999-12-31`). Página além da última mostra um atalho para a primeira.
- **Detalhe do pedido** (`/pedidos/{id}`, aberto pelo número na lista; o "voltar" mantém os filtros): resumo, itens com taxa e total (da API), pagamento e reembolso (o `404` deles significa "ainda não existe") e histórico de status com data e usuário. Os botões mostram só o próximo passo do fluxo (`fluxoStatus.ts`, espelho de `RegrasStatusPedido` usado apenas para esconder botões) e **Cancelar pedido** em Novo/Em preparo, com confirmação. Quem decide é a API: um `409` aparece na tela, e depois de cada ação tudo é recarregado, inclusive o histórico.
- **Pagamento e reembolso** (no detalhe do pedido): pedido sem pagamento e não cancelado mostra a escolha da forma (Pix, dinheiro, crédito ou débito) e **Registrar pagamento**, com confirmação do total; o valor é calculado pela API (`POST /api/pedidos/{id}/pagamento`). Pedido cancelado, pago e sem reembolso mostra **Confirmar reembolso** só para Admin (`POST /api/pedidos/{id}/reembolso`, sem corpo); o Funcionário vê apenas o aviso de reembolso pendente. `regrasPagamento.ts` espelha as regras só para esconder botões: recusas (`409`, como pagamento repetido ou em pedido cancelado) aparecem na tela e o pedido é recarregado.
- **Novo pedido** (`/pedidos/novo`, pelo link na lista): cliente (todos os cadastrados, por nome, com o endereço do cadastro sugerido na entrega), retirada ou entrega (endereço só na entrega; a taxa é da API), marmitas disponíveis no cardápio de hoje em Brasília e bebidas ativas, com quantidade por produto (vazio ou zero fica de fora), e observações. Não há total estimado: preços, nomes e taxa são definidos pela API, e ao criar a tela abre o detalhe do pedido. A validação é da API: o erro de um item (`itens[1].quantidade`) volta para a linha do produto enviado naquela posição, os demais aparecem junto ao campo, e regras ou conflitos (marmita que saiu do cardápio, `409`) como mensagem geral. As listas de escolha juntam todas as páginas de clientes e produtos (100 por vez), já que a API ainda não tem pesquisa por nome.
- **Clientes** (`/clientes`, pelo link no cabeçalho): lista paginada (a página fica na URL) com nome, telefone mascarado para exibição (a API guarda só os dígitos) e endereço. **Novo cliente** vale para os dois perfis; **Editar** (`/clientes/{id}/editar`) e **Excluir** (com confirmação) aparecem só para o Admin, e a API continua decidindo (`403`). A validação (obrigatórios, telefone com DDD, limites) é da API, com os erros junto a cada campo; endereço em branco vai como nulo. Cliente com pedidos não pode ser excluído: o `409` aparece na lista.
- **Produtos** (`/produtos`, pelo link no cabeçalho): lista paginada com nome, tipo, preço em reais, situação (ativo/inativo) e descrição, para os dois perfis. **Novo produto**, **Editar** (`/produtos/{id}/editar`, que também ativa e desativa) e **Excluir** aparecem só para o Admin, pois na API até o cadastro é restrito. O preço aceita o formato brasileiro (`12,50`, `1.234,56`); o que não for número vai como `0`, e a API responde com a mensagem da faixa de preço. A tela mostra os `409` de produto usado em pedidos ou no cardápio (exclusão) e de troca de tipo de produto que está no cardápio (edição); para tirar de venda um produto com histórico, desative-o.
- **Cardápio do dia** (`/cardapio`, pelo link no cabeçalho): abre no dia de hoje em Brasília, com seletor de data (na URL, `?data=AAAA-MM-DD`) e botão **Hoje**. Lista as marmitas do dia com o preço atual do produto e a disponibilidade, que os dois perfis alternam (`PATCH /api/cardapio/{id}/disponibilidade`). O Admin inclui marmitas (`POST /api/cardapio`); a escolha oferece só marmitas ativas fora daquele dia, mas a API revalida, e os `400` (produto inativo ou que não é marmita) e `409` (já no cardápio) aparecem na tela. Depois de cada ação o dia é recarregado (`useAcaoComRecarga`, em `src/compartilhado/`, também usado pelo detalhe do pedido).
- **Relatório financeiro** (`/relatorios/financeiro`; o link no cabeçalho só aparece para o Admin, e a API responde `403` ao Funcionário): período de criação dos pedidos na URL (`dataInicial`, `dataFinal`, fim inclusivo), que sem datas abre do primeiro dia do mês até hoje em Brasília. Mostra contagens de pedidos, pagos e reembolsados, total pago, reembolsado, pendente de reembolso e líquido, e o resumo por forma de pagamento, tudo como vem da API. Data ausente e período invertido aparecem junto ao campo; `dataFinal=9999-12-31` como mensagem geral.
- As listas de clientes e produtos compartilham `useListaPaginada` (página na URL, exclusão com recarga e aviso vindo do formulário), e a paginação e as mensagens de campo ficam em `src/compartilhado/` (`ControlesPaginacao.tsx`, `MensagensCampo.tsx`), usadas também pelas telas de pedidos.
- `npm test` (Vitest, sem rede: o `fetch` é simulado com corpos reais da API), `npm run lint` (oxlint) e `npm run build` (TypeScript + Vite) rodam também na CI.

### HTTPS, hosts e CORS no deploy

- `UseHsts` e `UseHttpsRedirection` só rodam fora de Development. O HSTS é enviado apenas para hosts não locais.
- Atrás de proxy reverso (Nginx, IIS, balanceador), configure `ForwardedHeaders` **antes** de `UseHsts`/`UseHttpsRedirection` para respeitar `X-Forwarded-Proto` e `X-Forwarded-For`, com proxies/redes conhecidos. Sem isso, o redirect pode entrar em loop e o rate limiting por IP enxerga todos os clientes com o IP do proxy:

  ```csharp
  builder.Services.Configure<ForwardedHeadersOptions>(options =>
  {
      options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
      options.KnownProxies.Add(IPAddress.Parse("[IP_DO_PROXY]"));
  });

  app.UseForwardedHeaders();
  ```

- Defina `AllowedHosts` para o domínio público (lista separada por `;`), por exemplo na variável de ambiente `AllowedHosts=api.exemplo.com`.
- CORS usa a política nomeada `frontend` com as origens de `Cors:OrigensPermitidas`. O `appsettings.json` deixa a lista vazia (nenhum navegador liberado) e o `appsettings.Development.json` libera `http://localhost:5173` (Vite). No deploy, informe a origem real, por exemplo `Cors__OrigensPermitidas__0=https://app.exemplo.com`. A API recusa subir com `*` ou com origem que não seja `http`/`https` só com esquema, host e porta (sem caminho nem barra final). A política aceita `GET`, `POST`, `PUT`, `PATCH` e `DELETE`, os cabeçalhos `Authorization` e `Content-Type`, expõe `Location` e `Retry-After` e não usa credenciais (o token vai no cabeçalho, não em cookie). `UseCors` roda antes da autenticação, para o preflight não receber `401`, e antes do rate limiting, para o `429` do login chegar legível ao navegador.

### Testes manuais e obtenção dos tokens

O `GestaoMarmitaria.Api.http` não versiona credenciais nem tokens. Copie `GestaoMarmitaria.Api/http-client.env.json.example` para `GestaoMarmitaria.Api/http-client.env.json` — arquivo ignorado pelo Git — e preencha os valores do ambiente `dev`:

- `adminEmail` e `adminSenha`: o Admin criado pelo seed `AdminInicial`.
- `funcionarioEmail` e `funcionarioSenha`: o Funcionário que será cadastrado pela própria requisição de registro.

Para obter os tokens:

1. Execute a requisição `loginAdmin`; a resposta preenche `loginAdmin.response.body.token` (access) e `loginAdmin.response.body.refreshToken`.
2. Com esse token, execute o `registrar` do Funcionário.
3. Execute `loginFuncionario`; a resposta preenche `loginFuncionario.response.body.token` e `loginFuncionario.response.body.refreshToken`.
4. Se o access token expirar (15 min), execute `renovarAdmin` ou `renovar` com o refresh correspondente; cada renovação rotaciona o refresh. O `logout` revoga todos os refresh do usuário, mas o access atual continua válido até o `exp`.

Selecione o ambiente `dev` no cliente HTTP (VS Code REST Client ou Visual Studio). O arquivo de exemplo contém apenas valores fictícios; nunca versione o `http-client.env.json` com credenciais reais. Se alguma chave ou senha de exemplo já tiver sido exposta, rotacione `Jwt:ChaveSecreta` e as senhas dos usuários.

## Endpoints

| Método | Rota | Operação |
| --- | --- | --- |
| POST | `/api/autenticacao/registrar` | Cadastrar usuário (só Admin) |
| POST | `/api/autenticacao/login` | Autenticar e receber access + refresh token (público) |
| POST | `/api/autenticacao/renovar` | Trocar o refresh por um par novo (público) |
| POST | `/api/autenticacao/logout` | Revogar todos os refresh ativos do usuário logado |
| POST | `/api/autenticacao/usuarios/{id}/revogar` | Revogar as sessões de um usuário (só Admin) |
| GET | `/api/status` | Status estático da API (não verifica o banco) |
| GET / POST | `/api/produtos` | Listar / cadastrar produtos |
| GET / PUT / DELETE | `/api/produtos/{id}` | Consultar / atualizar / excluir produto |
| GET / POST | `/api/cardapio` | Listar itens da data / incluir marmita |
| GET | `/api/cardapio/{id}` | Consultar item do cardápio |
| PATCH | `/api/cardapio/{id}/disponibilidade` | Alterar disponibilidade do item |
| GET / POST | `/api/clientes` | Listar / cadastrar clientes |
| GET / PUT / DELETE | `/api/clientes/{id}` | Consultar / atualizar / excluir cliente |
| GET / POST | `/api/pedidos` | Listar com filtros / criar pedido |
| GET | `/api/pedidos/{id}` | Consultar pedido com itens |
| PATCH | `/api/pedidos/{id}/status` | Atualizar andamento ou cancelar |
| GET / POST | `/api/pedidos/{id}/pagamento` | Consultar / registrar pagamento |
| GET / POST | `/api/pedidos/{id}/reembolso` | Consultar / confirmar reembolso |
| GET | `/api/relatorios/financeiro` | Relatório financeiro por período (só Admin) |

- Exceto o `login` e o `renovar`, tudo exige token (`401` sem ele); ações só do Admin respondem `403` ao Funcionário.
- Consultas `200`; cadastros `201` com `Location`; atualizações e exclusões `204`; entrada inválida `400`; inexistente `404`; conflito (vínculo, transição, duplicidade, tipo, concorrência) `409`; excesso de tentativas de login `429`.
- `GET /api/pedidos` retorna `itens`, `pagina`, `tamanhoPagina`, `totalRegistros` e `totalPaginas`. Filtros opcionais e combináveis, aplicados antes da contagem: `status`, `clienteId`, `dataInicial`, `dataFinal` (dias de Brasília), `pago` e `reembolsoPendente`. Página padrão 1, tamanho 20, máximo 100.
  Exemplo: `/api/pedidos?dataInicial=2026-10-01&dataFinal=2026-10-29&pagina=1&tamanhoPagina=20`.
- A resposta de pedido (listagem, `GET /api/pedidos/{id}` e `201` do `POST`) inclui `nomeCliente` ao lado de `clienteId`. Diferentemente do nome e do preço dos itens, ele é o nome **atual** do cadastro, sem cópia histórica: renomear o cliente muda também os pedidos antigos.
- `GET /api/clientes` e `GET /api/produtos` usam o mesmo envelope: `{ itens, pagina, tamanhoPagina, totalRegistros, totalPaginas }`, com `pagina` padrão 1, `tamanhoPagina` padrão 20 e máximo 100, ordenados por `id` crescente. Isso substitui o array direto retornado antes da versão atual (mudança incompatível para consumidores antigos).
- `pago=true`: com pagamento registrado (inclui cancelados e reembolsados); `pago=false`: sem pagamento.
- `reembolsoPendente=true`: cancelados com pagamento e sem reembolso; `false`: todos os demais. `true` com `pago=false` retorna lista vazia; valor inválido, `400`.
- `GET /api/relatorios/financeiro?dataInicial=AAAA-MM-DD&dataFinal=AAAA-MM-DD` (só Admin) exige as duas datas e recorta os pedidos por `DataCriacao` em dias de Brasília (início inclusivo, dia seguinte exclusivo). Retorna `dataInicial`, `dataFinal`, `totalPedidos`, `pedidosPagos`, `pedidosReembolsados`, `totalPago`, `totalReembolsado`, `totalReembolsoPendente`, `totalLiquido` (`totalPago - totalReembolsado`) e `porFormaPagamento` (quantidade e total por forma, ordenado pelo código). Pagamentos e reembolsos entram pelo pedido a que pertencem, sem recalcular valores históricos; período sem pedidos retorna zeros e lista vazia. Período invertido e datas ausentes retornam `400` com `errors`; `dataFinal=9999-12-31` retorna `400` com `{ mensagem }`.

### Produtos e cardápio diário

- `tipo`: Marmita=1, Bebida=2 (0, 99 e omissão retornam `400`). O PUT que mude o `tipo` de um produto presente no cardápio retorna `409`.
- `POST /api/cardapio` com `{ "data": "2026-11-01", "produtoId": 2 }` inclui uma marmita ativa, já disponível. Produto inexistente, bebida ou inativo retorna `400`; repetição na mesma data, `409`. O mesmo produto pode estar em vários dias.
- `GET /api/cardapio?data=AAAA-MM-DD` (data obrigatória) é a lista de gerenciamento: inclui itens indisponíveis e retorna `[]` sem itens. Nome e preço vêm do catálogo atual.
- `PATCH /api/cardapio/{id}/disponibilidade` com `{ "disponivel": false }` retorna `204`; não altera `Produto.Ativo`, outros dias nem pedidos antigos. Não há controle de estoque.
- Pedido com marmita ausente ou indisponível no cardápio de hoje é rejeitado inteiro com `400`. Cardápio futuro não libera a venda de hoje.

## Autenticação e autorização

- `Usuario`: Nome, Email (único), SenhaHash (`PasswordHasher<Usuario>`) e Perfil (Admin=1, Funcionario=2).
- `registrar` (`nome`, `email`, `senha` com mínimo de 10 e máximo de 128 caracteres, `perfil`): `201` com `usuarioId`; e-mail repetido `409`, inclusive em cadastros simultâneos (a corrida é decidida pelo índice único de `Usuario.Email`).
- `login` (`[AllowAnonymous]`): `200` com `token` (access), `expiraEm`, `refreshToken`, `refreshExpiraEm`, `email` e `perfil`; credenciais inválidas retornam `400` com mensagem única. A rota tem rate limiting por IP: por padrão, 5 requisições a cada 60 segundos; o excedente retorna `429` com `Retry-After`. Os limites ficam em `RateLimiting:Login` (`LimiteTentativas` e `JanelaEmSegundos`) e o estado é mantido em memória por processo — em várias instâncias, cada uma tem seu próprio contador.
- O e-mail é normalizado (Trim + minúsculas) no cadastro, no login e no seed, e a consulta de login usa `AsNoTracking()`. Quando o e-mail não existe, o login executa uma verificação de hash fictícia para igualar o tempo de resposta. A migration `NormalizarEmailsUsuarios` normaliza linhas antigas e aborta com mensagem clara se houver e-mails equivalentes que colidam.
- Tentativas de login inválidas são registradas com `ILogger` incluindo o e-mail; senha, token e hash nunca são registrados.
- Access token HS256 com claims `jti`, `NameIdentifier`, `Email` e `Role`, validade em `Jwt:ExpiracaoEmMinutos` (padrão de 15 minutos, aceita de 5 a 60) e sem tolerância de relógio.
- Refresh token opaco (64 bytes aleatórios em Base64Url), guardado no banco apenas como hash SHA-256 (`RefreshTokens`), com validade em `Jwt:ExpiracaoRefreshEmDias` (padrão de 7 dias, aceita de 1 a 90). `POST /api/autenticacao/renovar` (`[AllowAnonymous]`) recebe `{ "refreshToken": "..." }`, rotaciona na mesma família e devolve um par novo; o refresh anterior é revogado. Reutilizar um refresh já rotacionado revoga a família inteira e retorna `401`. A rotação roda em transação Serializable, e conflito `40001` retorna `409`.
- `POST /api/autenticacao/logout` exige access token e revoga todos os refresh ativos do usuário (`204`). `POST /api/autenticacao/usuarios/{id}/revogar` (só Admin) faz o mesmo para outro usuário e retorna `404` se ele não existir. A revogação vale imediatamente para o refresh; um access token já emitido continua válido até o `exp` (no máximo 15 minutos). Para invalidar todos na hora, rotacione `Jwt:ChaveSecreta`, o que obriga todos a autenticar de novo.
- Limpeza: um `BackgroundService` executa na subida e a cada `LimpezaRefreshTokens:IntervaloEmHoras` (padrão 24, aceita 1–168), apagando tokens cuja expiração ou revogação seja mais antiga que `LimpezaRefreshTokens:RetencaoEmDias` (padrão 30, aceita 1–365). Tokens ativos e recém-revogados são preservados; a retenção mantém a detecção de reuso por um tempo, mas tokens apagados deixam de derrubar a família (passam a responder apenas `401`). Falhas são registradas e a rotina tenta de novo no próximo intervalo.
- Desativar ou rebaixar um usuário não invalida tokens já emitidos — o novo perfil só passa a valer no próximo login (ou quando o token atual expirar). Ao expirar o access token, a API responde `401` e o cliente usa o refresh; se ele também estiver expirado/revogado, precisa fazer login outra vez.
- Todos os controllers têm `[Authorize]` na classe; as ações exclusivas do Admin usam `[Authorize(Policy = Politicas.SomenteAdmin)]`, uma política registrada em `Program.cs` que exige o papel `Papeis.Admin`.
- O seed `AdminInicial` cria o primeiro Admin a partir de `Nome`, `Email` e `Senha` em User Secrets. Ele só age quando não há Admin e não altera usuários existentes.

| Operação | Admin | Funcionário |
| --- | --- | --- |
| Consultar e cadastrar clientes | Sim | Sim |
| Editar e excluir clientes | Sim | Não |
| Criar e consultar pedidos, atualizar andamento, cancelar, registrar pagamento | Sim | Sim |
| Consultar reembolso | Sim | Sim |
| Confirmar reembolso | Sim | Não |
| Consultar produtos e cardápio; alterar disponibilidade | Sim | Sim |
| Consultar histórico de status e auditoria de pagamento/reembolso | Sim | Sim |
| Consultar o relatório financeiro | Sim | Não |
| Renovar a própria sessão e fazer logout | Sim | Sim |
| Revogar as sessões de outro usuário | Sim | Não |
| Cadastrar, editar e excluir produtos; incluir marmita no cardápio | Sim | Não |
| Cadastrar usuários | Sim | Não |

O Funcionário também cancela pedidos; se o pedido estiver pago, a devolução fica pendente até o Admin confirmar o reembolso. O relatório financeiro é exclusivo do Admin.
Antes de um deploy: runtime .NET 10 na versão 10.0.16 ou superior (CVE-2026-128145), chave JWT em cofre ou variável de ambiente, `Jwt:ExpiracaoEmMinutos` curto, `Jwt:ExpiracaoRefreshEmDias` adequado ao risco e HTTPS configurado (fora de Development a API já exige HTTPS).

### Auditoria

- Cada `PATCH /api/pedidos/{id}/status` (inclusive cancelamento) insere uma linha em `HistoricoStatusPedido` com status anterior, status novo, usuário (`ClaimTypes.NameIdentifier`) e data UTC. A tabela tem FK `Restrict` para `Pedidos` e `Usuarios`, então o histórico não é apagado por cascata.
- `Pagamento` e `Reembolso` ganharam `UsuarioRegistroId` e `DataRegistro`, anuláveis e com FK `Restrict` para `Usuarios`. Linhas anteriores à migration permanecem com os campos nulos (usuário desconhecido).
- `GET /api/pedidos/{id}/historico` (Admin ou Funcionário) retorna as transições em ordem de `dataAlteracao` e `id`: `id`, `statusAnterior`, `statusNovo`, `usuarioId`, `usuarioNome` e `dataAlteracao` (UTC). Pedido sem transições retorna `200` com `[]`; pedido inexistente, `404`.
- `GET /api/pedidos/{id}/pagamento` e `GET /api/pedidos/{id}/reembolso` incluem `usuarioRegistroId`, `usuarioRegistroNome` e `dataRegistro` (também presentes na resposta `201` do respectivo POST). Em registros anteriores à migration, esses campos vêm nulos. As alterações são aditivas e não quebram o contrato anterior.
- O histórico não é paginado; um pedido tem no máximo as transições do fluxo (incluindo o cancelamento).
- A migration `AdicionarAuditoriaOperacoes` cria a tabela e as colunas sem alterar dados existentes; o `Down()` remove apenas a estrutura de auditoria.

## Regras de negócio

- Cliente e produtos devem existir e estar ativos; os itens têm quantidade positiva e sem produtos repetidos.
- Limites de entrada: quantidade por item de 1 a 100; o pedido aceita de 1 a 50 itens distintos; observações até 500 caracteres; endereço até 300.
- Entrega exige endereço e aplica `Entrega:Taxa`; retirada não tem endereço e a taxa é zero. Nome e preço dos itens, endereço e taxa ficam gravados no pedido.
- Status: entrega Novo → EmPreparo → Pronto → SaiuParaEntrega → Entregue; retirada Pronto → Entregue. Saltos, retornos e repetição são bloqueados.
- Cancelado (=6) só a partir de Novo ou EmPreparo; é terminal e preserva itens, valores e pagamento.
- Pagamento: um por pedido, integral, com valor calculado no backend (itens + taxa). Formas: Pix=1, Dinheiro=2, CartaoCredito=3, CartaoDebito=4. Não altera o status; pedido cancelado não aceita novo pagamento (`409`).
- Reembolso: `POST /api/pedidos/{id}/reembolso` sem corpo, só para pedido cancelado e pago; copia o valor do pagamento (taxa inclusa) e é único por pagamento (`409` se repetir). O pagamento original permanece no histórico. Apenas confirma uma devolução feita manualmente, sem movimentação bancária.
- Relatório financeiro: soma os pagamentos e reembolsos dos pedidos criados no período; `totalReembolsoPendente` considera cancelados com pagamento e sem reembolso. `totalPedidos` inclui todos os status, inclusive cancelados sem pagamento, que não entram em nenhum total financeiro.
- Instantes são gravados em UTC; datas do cardápio usam `date`. Os filtros usam dias de Brasília (início inclusivo, fim exclusivo no dia seguinte); período invertido e data final `9999-12-31` retornam `400`.

## Decisões técnicas

- DTOs definem entradas e validações; respostas usam DTOs próprios (`ClienteRespostaDto`, `ProdutoRespostaDto`, `PedidoRespostaDto` etc.) e não expõem entidades nem navegações. A normalização de telefone (só dígitos) fica em `Infra/Regras/NormalizacaoTelefone`.
- `RegrasStatusPedido` (classe estática) isola as transições e é testada sem HTTP nem banco. Os controllers só traduzem o resultado dos serviços (`PedidoService`, `CardapioService`, `PagamentoService`, `SessaoService`) para HTTP; os serviços concentram consulta, validação e persistência e devolvem resultados tipados, sem `IActionResult`.
- Índice único com FK Restrict garante um pagamento por pedido, um reembolso por pagamento e um item por data e produto; a violação do índice esperado retorna `409`. `Pedido.DataCriacao` e `Pedido.Status` têm índices não únicos para a listagem.
- Access token JWT sem consulta ao banco (`TokenService` + JwtBearer), com a chave em User Secrets; a sessão longa fica no refresh token persistido como hash SHA-256. Hash de senha com `PasswordHasher`, sem adotar o Identity completo.
- A criação de pedido, a atualização de status, o registro de pagamento, o reembolso, o PATCH de disponibilidade, a renovação de sessão e a revogação de sessões pelo Admin rodam em transação Serializable com `CommitAsync`; falha de serialização (SQLSTATE 40001, solta ou envolvida por `DbUpdateException`/`InvalidOperationException` do EF) retorna `409`. A concorrência é coberta pelos testes de integração, inclusive o `40001` envolvido e duas renovações simultâneas do mesmo refresh.
- `FalhasBanco` centraliza a detecção de `40001` (percorrendo a cadeia de exceções) e da violação do índice único esperado, cujos nomes vêm de `IndicesUnicos` e são fixados no mapeamento com `HasDatabaseName`. As transações Serializable são abertas por `ExecucaoTransacional.ExecutarSerializavelAsync`, que repete a operação em uma transação nova (até 3 tentativas, com espera curta e aleatória e o `ChangeTracker` limpo) quando o banco acusa `40001` e, esgotadas as tentativas, traduz o conflito no resultado tipado de cada serviço (`409`). A renovação de sessão usa uma única tentativa: repeti-la depois que outra requisição rotacionou o mesmo token seria lida como reuso e revogaria a família; o `CommitAsync` continua explícito logo após o `SaveChangesAsync`. `JwtSettings.Validar` e `AdminInicialSettings.Validar` falham cedo quando a configuração está ausente ou inválida; `EntregaSettings` usa `AddOptions` com `ValidateOnStart`.
- Datas de negócio usam `TimeProvider` injetado (padrão do sistema) em vez de `DateTime.UtcNow`. `FusoBrasilia` centraliza `America/Sao_Paulo` e a conversão de data local para UTC; os testes usam `FakeTimeProvider` para fixar o relógio. O `IPasswordHasher<Usuario>` também vem do DI. Ações e serviços assíncronos recebem `CancellationToken` e o repassam ao EF; `ExecucaoTransacional` o repassa à abertura da transação.
- Listagens paginadas compartilham `Paginacao.BuscarPaginaAsync` (janela e página excedente vazia) e o envelope `ItensPaginadosRespostaDto<T>.Criar`. O mapeamento do EF fica em `Infra/Data/Configuracoes/`, uma classe `IEntityTypeConfiguration<T>` por entidade, e `AppDbContext.OnModelCreating` apenas aplica essas configurações — sem alterar o modelo já migrado.
- `Microsoft.EntityFrameworkCore.Relational` e `Microsoft.EntityFrameworkCore.Design` estão alinhados com `Microsoft.AspNetCore.*` e os pacotes de teste no patch 10.0.15 (Npgsql 10.0.3). O `.github/dependabot.yml` abre PRs semanais para NuGet, agrupa `Microsoft.*` e as ferramentas de teste e ignora atualizações de major, que exigem decisão explícita.

## Testes

```bash
dotnet test GestaoMarmitaria.slnx
```

- **Automatizados:** 231 testes aprovados em 15/12/2026 — 130 unitários (8 da regra de reembolso pendente + 8 do recorte de período em Brasília + 28 de transição e cancelamento de status + 23 de falhas de banco, JWT e seed + 1 do `40001` envolvido + 5 de rate limiting + 4 de política de senha no seed + 5 de normalização de e-mail + 11 de limites de expiração do access/refresh + 3 de emissão do token + 4 do refresh token + 13 da configuração de limpeza + 2 do fuso de Brasília + 9 da configuração de CORS + 6 da repetição em conflito de serialização) e 101 de integração HTTP/PostgreSQL. Build com 0 avisos.
- **Integração:** usa `WebApplicationFactory<Program>` e PostgreSQL local. A fixture lê `ConnectionStrings:DefaultConnection` dos User Secrets (ou de variável de ambiente), cria um banco `gm_test_*` com as migrations, injeta a chave JWT e o `AdminInicial` de teste por variáveis de ambiente e apaga o banco ao final. O usuário do PostgreSQL precisa de permissão `CREATEDB`. Cobre `401`/`403`, login/registro, renovação/rotação/revogação de sessão, limpeza de refresh tokens, filtros e datas, dados históricos, pagamento, reembolso, relatório financeiro, cardápio, exclusões, concorrência, auditoria, paginação, HTTPS/hosts e CORS (preflight, origem não permitida, `401` e `429` com cabeçalhos). Para rodar só a integração: `dotnet test GestaoMarmitaria.slnx --filter "FullyQualifiedName~IntegrationTests"`.
- **CI:** `.github/workflows/ci.yml` roda em push/PR para `main` e manualmente (`workflow_dispatch`). O job `Build e testes` (exigido pelo ruleset) usa .NET 10, PostgreSQL 17 como serviço, `restore`, `build` e `test` com a connection string em variável de ambiente (sem User Secrets). A fixture cria e apaga o banco `gm_test_*` pelas migrations. Primeira execução em `004e55d`: [run 43135629329](https://github.com/Gabriel-braga-ol/gestao-marmitaria/actions/runs/43135629329); a suíte com refresh token passou no [run 43139053401](https://github.com/Gabriel-braga-ol/gestao-marmitaria/actions/runs/43139053401) (`b3fbfd7`), com 169 testes. O job `Frontend` roda `npm ci`, `npm run lint`, `npm test` e `npm run build` (com `VITE_API_URL` só para compilar) em `GestaoMarmitaria.Web/` com Node.js 24.
- **Manuais (`.http`):** perfis (Admin, Funcionário e sem token), permissões (`401`/`403`), criação e consulta de pedido, clientes, produtos, cardápio, disponibilidade, histórico de status, renovação, logout, revogação de sessão, reembolso e relatório financeiro (período válido, invertido e `dataFinal=9999-12-31`). Em 07/11 o arquivo foi reduzido: só mantém requisições com `Authorization`, o `login`/`renovar` e os testes intencionais de `401`.
- **Validação em PostgreSQL (11/11):** banco separado `gestao_marmitaria_val_20261111a`. Seed criou o Admin e o login retornou `200`; reinício não duplicou o Admin. Confirmados `409` na troca de `tipo` e na exclusão de produto vinculado só ao cardápio, cancelamento por Funcionário (`204`, status `6`) e concorrência: pagamentos duplicados (`201`+`409`), status duplicados (`204`+`409`), pagamento × cancelamento (`201`+`204` ou `204`+`409`), pedido × disponibilidade (`201`+`204`) e 5 pedidos simultâneos (5×`201`). O `40001` apareceu nos testes automatizados e revelou o `500` corrigido em `FalhasBanco`.
- **Não verificados:** carga alta, clientes reais após o token expirar, rotação/revogação em clientes reais e deploy; o `.http` não foi executado nos clientes HTTP.

## Estrutura de pastas

- `GestaoMarmitaria.Api/Features/`: um diretório por assunto (`Autenticacao`, `Clientes`, `Produtos`, `Cardapio`, `Pedidos`, `Pagamentos`), com controller, serviço e DTOs; `Compartilhado/` guarda `PaginacaoDto`, o helper `Paginacao` e o envelope `ItensPaginadosRespostaDto<T>`, e `Pedidos/Regras/` a transição de status. Os serviços devolvem resultados tipados e os controllers fazem só o mapeamento HTTP.
- `GestaoMarmitaria.Api/Infra/`: `Data/` (contexto, `FalhasBanco`, `IndicesUnicos` e `ExecucaoTransacional`), `Data/Configuracoes/` (mapeamento `IEntityTypeConfiguration<T>` por entidade), `Configurations/` (settings e `PoliticaSenha`), `Regras/` (normalização de e-mail e telefone e `FusoBrasilia`), `Seguranca/` (`Papeis`, `Politicas`, extensão de `ClaimsPrincipal`, `RateLimitingExtensions` e `CorsExtensions`) e `Services/` (tokens, limpeza e seed). `Models/` e `Enums/` permanecem na raiz, com namespace estável para o EF.
- `GestaoMarmitaria.Api/Migrations/`: evolução do banco.
- `GestaoMarmitaria.Web/`: frontend React/TypeScript (Vite); `src/compartilhado/` guarda a configuração da URL da API e o cliente HTTP (`http.ts`); `src/features/autenticacao/` o login, a sessão, a renovação (inclusive a automática, em `requisicaoAutenticada.ts`) e a rota protegida; `src/features/layout/` o cabeçalho das telas com sessão; `src/features/inicio/` a página inicial; `src/features/pedidos/` a listagem, o detalhe (com status, pagamento e reembolso) e a criação de pedidos; `src/features/clientes/` e `produtos/` as telas de cadastro; `cardapio/` a tela do cardápio do dia; `relatorios/` o relatório financeiro. Formatação de moeda e data, o dia de Brasília e a paginação ficam em `src/compartilhado/`. Os testes ficam ao lado do código (`*.test.ts`).
- `GestaoMarmitaria.Tests/`: testes unitários e de integração (`IntegrationTests/`). `docs/PROGRESSO.md`: estado atual e ponto de retomada. `.github/dependabot.yml`: atualizações semanais de NuGet, npm do frontend e das actions do CI (majors de NuGet e npm exigem decisão explícita). `.github/workflows/ci.yml`: build e testes com PostgreSQL no GitHub Actions.

## Próximos passos

- Swagger UI (o documento OpenAPI já é publicado por `MapOpenApi` em Development) e deploy da API e do frontend.
- Avaliar revogação imediata do access token após logout (hoje vale até o `exp`) e rate limiting distribuído se houver mais de uma instância.
