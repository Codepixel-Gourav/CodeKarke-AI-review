import {defineConfig,devices} from '@playwright/test'
import pages from './playwright.pages.config'

export default defineConfig({
  ...pages,
  testMatch:'**/platforms.spec.ts',
  projects:[
    {name:'iPad WebKit', use:{...devices['iPad Pro 11'],browserName:'webkit'}},
    {name:'iPhone WebKit',use:{...devices['iPhone 13'],browserName:'webkit'}},
    {name:'Android Chromium',use:{...devices['Pixel 7'],browserName:'chromium'}},
    {name:'Desktop Firefox',use:{...devices['Desktop Firefox'],browserName:'firefox'}},
  ],
})
