import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  server: {
    port: 5173,
    // Cuando el backend exista, el front llama a /api y Vite lo reenvía.
    proxy: { '/api': 'http://localhost:3000' },
  },
})
