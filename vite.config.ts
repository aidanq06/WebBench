import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Discover both lazy worker dependencies before the first run. Otherwise
  // Vite can refresh the page partway through opening a model in development.
  optimizeDeps: { include: ['@mlc-ai/web-llm', '@huggingface/transformers'] },
  worker: { format: 'es' },
  test: { include: ['tests/**/*.test.{ts,tsx}'] },
})
