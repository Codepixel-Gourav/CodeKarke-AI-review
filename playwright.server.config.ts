import { defineConfig } from '@playwright/test'
import config from './playwright.config'

const baseURL = 'http://127.0.0.1:4175'

export default defineConfig({
  ...config,
  use: { ...config.use, baseURL },
  webServer: {
    command: 'npm start',
    env: { JITSI_ORIGIN: 'https://meeting.example.org', JUDGE_NODE: process.execPath, DB_URL: 'jdbc:h2:mem:browser', HOST: '127.0.0.1', PORT: '4175' },
    url: baseURL,
  },
})
