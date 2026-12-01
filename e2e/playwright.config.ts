import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  use: { baseURL, headless: true, trace: 'on', screenshot: 'on', video: 'on' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [{
    cwd: '.',
    command: 'bash support/start-preview.sh',
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    timeout: 180000,
  }],
});
