import { defineConfig } from '@playwright/test';
import config from '../playwright.config';

// Use the phone project and its first-visit preferences with the actual built site.
export default defineConfig({
  ...config,
  webServer: undefined,
  testDir: '.',
  testMatch: 'pwa.spec.ts',
  outputDir: '../test-results/pwa',
  workers: 1,
  timeout: 60_000,
  projects: [{ name: 'pwa', use: config.projects![1].use }],
});
