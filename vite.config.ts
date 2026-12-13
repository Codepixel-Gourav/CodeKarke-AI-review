import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/CodeKarke-AI/' : '/',
  publicDir: ".runtime-assets",
  optimizeDeps: { include: ["sql.js", "quickjs-emscripten", "@runno/wasi"] },
  worker: { format: "es" },
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8080',
    },
  },
}))
