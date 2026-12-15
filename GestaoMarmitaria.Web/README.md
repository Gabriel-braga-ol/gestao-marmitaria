# GestaoMarmitaria.Web

Frontend React + TypeScript (Vite) da API Gestão Marmitaria.

```bash
npm install
npm run dev     # http://localhost:5173 (porta fixa: é a origem liberada no CORS da API)
npm run lint
npm run build
```

A URL da API vem de `VITE_API_URL` (`.env.development` aponta para `http://localhost:5149`).
Suba a API com `dotnet run --project GestaoMarmitaria.Api --launch-profile http` na raiz do repositório.
