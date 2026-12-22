import { defineConfig } from '@playwright/test'

const cloud = process.env.E2E_SYNC === '1'
const baseURL = cloud ? 'http://127.0.0.1:8788' : 'http://127.0.0.1:4173'
const server = process.env.E2E_PREVIEW ? 'preview' : 'dev'

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: !!process.env.CI,
  use: {
    baseURL,
    browserName: 'chromium',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 720 } } },
    { name: 'mobile', use: { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: cloud ? 'npm run preview:sync' : `npm run ${server} -- --host 127.0.0.1 --port 4173 --strictPort`,
    url: baseURL,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
  },
})
