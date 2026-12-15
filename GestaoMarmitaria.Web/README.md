# GestaoMarmitaria.Web

Frontend React + TypeScript (Vite) da API Gestão Marmitaria.

```bash
npm install
npm run dev     # http://localhost:5173 (porta fixa: é a origem liberada no CORS da API)
npm run lint
npm test
VITE_API_URL=http://localhost:5149 npm run build
```

A URL da API vem de `VITE_API_URL` (`.env.development` aponta para `http://localhost:5149`; os testes usam `.env.test`).
O build roda em modo production e não lê o `.env.development`: sem a variável, ele falha de propósito.
Suba a API com `dotnet run --project GestaoMarmitaria.Api --launch-profile http` na raiz do repositório.
