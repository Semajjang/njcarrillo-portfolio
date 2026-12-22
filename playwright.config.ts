import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  timeout: 15_000,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 2 : 4,
  use: { baseURL: 'http://localhost:4321', channel: 'chrome', actionTimeout: 5_000 },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4321',
    url: 'http://localhost:4321',
    reuseExistingServer: !process.env.CI,
  },
});
