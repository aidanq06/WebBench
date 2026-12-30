import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { ownerAccess } from './server/vite-owner.ts'

export default defineConfig(({ mode }) => ({
  plugins: [react(), ownerAccess(loadEnv(mode, process.cwd(), 'WEBBENCH_'))],
  build: {
    rolldownOptions: {
      output: {
        chunkFileNames: chunk => chunk.name === 'PrototypeTools' ? 'private/[name]-[hash].js' : 'assets/[name]-[hash].js',
        assetFileNames: asset => asset.names.includes('PrototypeTools.css') ? 'private/[name]-[hash][extname]' : 'assets/[name]-[hash][extname]',
      },
    },
  },
  // Discover both lazy worker dependencies before the first run. Otherwise
  // Vite can refresh the page partway through opening a model in development.
  optimizeDeps: { include: ['@mlc-ai/web-llm', '@huggingface/transformers'] },
  worker: { format: 'es' },
  test: { include: ['tests/**/*.test.{ts,tsx}'] },
}))
