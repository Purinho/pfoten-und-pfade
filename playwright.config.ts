import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  workers: 1,
  expect: {
    timeout: 8_000,
  },
  fullyParallel: true,
  retries: 0,
  reporter: [['./tests/e2e/helpers/compact-reporter.ts']],
  use: {
    baseURL: 'http://127.0.0.1:4189',
    locale: 'de-DE',
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
    trace: 'off',
    video: 'off',
  },
  projects: [
    {
      name: 'tablet-16-10',
      use: {
        viewport: { width: 1280, height: 800 },
        hasTouch: true,
      },
    },
    {
      name: 'tablet-4-3',
      use: {
        viewport: { width: 1024, height: 768 },
        hasTouch: true,
      },
    },
    {
      name: 'desktop-16-9',
      use: {
        viewport: { width: 1280, height: 720 },
      },
    },
  ],
  webServer: {
    command: 'npm run preview -- --port 4189 --host 127.0.0.1',
    url: 'http://127.0.0.1:4189',
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
