import { defineConfig } from '@playwright/test'
import config from './playwright.config'

const baseURL = 'http://127.0.0.1:4174/CodeKarke-AI/'

export default defineConfig({
  ...config,
  use: { ...config.use, baseURL },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4174 --strictPort',
    url: baseURL,
  },
})
