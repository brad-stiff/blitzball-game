import { resolve } from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  root: resolve('src/renderer'),
  plugins: [react()],
  resolve: {
    alias: {
      '@renderer': resolve('src/renderer/src'),
      '@game': resolve('src/game')
    }
  },
  server: {
    host: '127.0.0.1',
    port: 4731,
    strictPort: true
  },
  preview: {
    host: '127.0.0.1',
    port: 4731,
    strictPort: true
  },
  build: {
    outDir: resolve('dist'),
    emptyOutDir: true
  }
})
