const urlApi = import.meta.env.VITE_API_URL

if (!urlApi) {
  throw new Error('Configure VITE_API_URL (veja .env.development).')
}

// Sem barra final: os caminhos das chamadas já começam com "/api/...".
export const URL_API = urlApi.replace(/\/+$/, '')
