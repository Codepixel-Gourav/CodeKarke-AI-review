import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ command, isPreview, mode }) => {
  const origin=loadEnv(mode,'.').VITE_LEARNING_ORIGIN
  if(origin && (!origin.startsWith('https://') || new URL(origin).origin!==origin))
    throw Error('VITE_LEARNING_ORIGIN must be a bare HTTPS origin without credentials or path')
  return ({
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
})})
