import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // O build usa o modo production, que não lê o .env.development. Sem a URL, o
  // bundle seria gerado só com o erro de configuração (página em branco), então
  // o build falha aqui. loadEnv também lê VITE_API_URL das variáveis de ambiente.
  const urlApi = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL

  if (command === 'build' && !urlApi) {
    throw new Error(
      'Defina VITE_API_URL para o build, por exemplo: VITE_API_URL=https://api.exemplo.com npm run build',
    )
  }

  return {
    plugins: [react()],
    server: {
      // A API só libera CORS para http://localhost:5173; se a porta estivesse
      // ocupada, o Vite subiria em outra e toda chamada seria recusada.
      port: 5173,
      strictPort: true,
    },
  }
})
