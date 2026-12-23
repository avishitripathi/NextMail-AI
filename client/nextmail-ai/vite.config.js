import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In development, "/api" is forwarded to the local backend so the browser sees one origin.
const proxy = { '/api': process.env.API_PROXY_TARGET || 'http://localhost:3000' }

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy },
  preview: { proxy },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
  },
})
