import { defineConfig, devices } from '@playwright/test';

// PBI-T-09: the packaged visual in a static harness that feeds recorded data views.
export default defineConfig({
  testDir: 'test/e2e',
  use: { baseURL: 'http://localhost:4318/' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'node scripts/serve.mjs 4318', url: 'http://localhost:4318/index.html', reuseExistingServer: true },
});
