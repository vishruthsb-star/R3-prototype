import { defineConfig } from '@playwright/test'

const port = 5199

/**
 * End-to-end tests run against the Vite dev server (the specs import app modules to seed state).
 * They use the Chrome that is already installed (`channel: 'chrome'`), so no browser download is needed.
 * Set PW_CHANNEL=chromium to use Playwright's own browser after `npx playwright install chromium`.
 */
export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results/artifacts',
  fullyParallel: true,
  reporter: [['list']],
  timeout: 90_000,
  use: {
    baseURL: `http://localhost:${port}/R3-prototype/`,
    channel: process.env.PW_CHANNEL === 'chromium' ? undefined : 'chrome',
    viewport: { width: 393, height: 852 },
  },
  webServer: {
    command: `npx vite --port ${port} --strictPort`,
    url: `http://localhost:${port}/R3-prototype/`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
