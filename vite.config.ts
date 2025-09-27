import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
  ],
  server: {
    allowedHosts: ["puny-islands-hope.loca.lt"],
    proxy: {
      '/stream': {
        target: 'https://tt402c-81-25-52-38.ru.tuna.am',
        changeOrigin: true,
        secure: false,
      },
    },
  }
})
