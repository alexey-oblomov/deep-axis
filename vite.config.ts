import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    host: '127.0.0.1',
    port: 5280,
    strictPort: true,
    watch: {
      ignored: [
        '**/public/media/**',
        '**/src/generated/**',
        '**/design-system/**',
        '**/docs/**',
        '**/dist/**',
        '**/*.tmpdir/**',
        '**/.*.tmpdir/**',
        '**/*.tmp',
        '**/.tmp*/**',
      ],
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 5281,
    strictPort: true,
  },
})
