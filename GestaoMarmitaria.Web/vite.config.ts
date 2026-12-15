import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // A API só libera CORS para http://localhost:5173; se a porta estivesse
    // ocupada, o Vite subiria em outra e toda chamada seria recusada.
    port: 5173,
    strictPort: true,
  },
})
