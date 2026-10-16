import { defineConfig, devices } from '@playwright/test';

// Isolated Auth fixture: never sends email or changes the hosted project.
export default defineConfig({
  testDir: './tests/recovery',
  outputDir: '/tmp/stride-recovery-results',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:3000', trace: 'off' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
  webServer: [
    { command: 'node tests/fixtures/recovery-auth-server.mjs', url: 'http://127.0.0.1:54329/health', reuseExistingServer: false },
    { command: 'npm run dev', url: 'http://127.0.0.1:3000/api/health', reuseExistingServer: false, timeout: 120000,
      env: { NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54329', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_recovery_fixture' } },
  ],
});
