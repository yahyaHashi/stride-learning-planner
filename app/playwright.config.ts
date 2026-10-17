import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: '/tmp/stride-playwright-results',
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  timeout: 60000,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:3000', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
  webServer: [
    { command: 'node tests/fixtures/recovery-auth-server.mjs', url: 'http://127.0.0.1:54329/health', reuseExistingServer: !process.env.CI },
    { command: process.env.CI ? 'npm run start' : 'npm run dev', url: 'http://127.0.0.1:3000/api/health', reuseExistingServer: !process.env.CI, timeout: 120000,
      env: { NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54329', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_e2e_fixture', STRIDE_E2E_ROUTES: '1' } },
  ],
});
