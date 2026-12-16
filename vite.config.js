import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Lokal geliştirmede /api/cekilis isteklerini Vercel fonksiyonuyla aynı handler'a yönlendirir
// (Upstash env'leri yoksa bellek içi depo kullanılır).
const localApi = () => ({
  name: 'local-cekilis-api',
  configureServer(server) {
    server.middlewares.use('/api/cekilis', async (req, res) => {
      const mod = await server.ssrLoadModule('/server/cekilis.js')
      return mod.default(req, res)
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localApi()],
})
