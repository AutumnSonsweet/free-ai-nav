import { defineConfig, devices } from '@playwright/test';

/**
 * A port of its own for each run, so the tests never land on a server left running. Chosen here
 * and inherited by the worker processes through the environment.
 */
process.env.E2E_PORT ??= String(43_000 + Math.floor(Math.random() * 6_000));
const url = `http://127.0.0.1:${process.env.E2E_PORT}/`;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // Two browsers at a time leave the machine room for what else it runs.
  workers: 2,
  // WebKit needs most of a minute for the longest of them when the machine is busy.
  timeout: 120_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: url,
    trace: 'retain-on-failure',
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
  },
  // The three engines browsers are built on. Window sizes and colour schemes are set per test.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  // Builds first, so the tests always see the current code.
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${process.env.E2E_PORT} --strictPort`,
    url,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
