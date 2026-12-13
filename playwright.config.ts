import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  use: { baseURL: 'http://localhost:3210', channel: process.env.PLAYWRIGHT_CHANNEL || undefined, actionTimeout: 20_000, trace: 'retain-on-failure' },
  webServer: { command: 'npm run dev -- --port 3210', url: 'http://localhost:3210/login', timeout: 120_000, env: { NEXT_PUBLIC_FIREBASE_EMULATORS: 'true' } },
});
