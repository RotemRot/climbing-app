import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  use: {
    viewport: { width: 390, height: 844 },
    locale: 'he-IL',
    baseURL: 'http://localhost:4173/climbing-app/',
    // shortcut: this container's Chromium path; drop launchOptions when running where 'npx playwright install' was used.
    launchOptions: { executablePath: '/opt/pw-browsers/chromium' },
  },
  webServer: { command: 'npm run build && npm run preview', port: 4173, reuseExistingServer: true, timeout: 120_000 },
});
