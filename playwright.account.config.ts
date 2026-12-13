import { defineConfig } from '@playwright/test'
import config from './playwright.config'

const baseURL = 'http://127.0.0.1:4176'
export default defineConfig({
  ...config,
  testMatch: 'account.spec.ts',
  use: { ...config.use, baseURL },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4176 --strictPort --bypass-lock',
    env: { VITE_SUPABASE_URL: 'https://student.test', VITE_SUPABASE_PUBLISHABLE_KEY: 'test-key' },
    url: baseURL,
  },
})
