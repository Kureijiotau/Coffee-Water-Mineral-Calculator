import { existsSync } from 'node:fs';
import { chromium, defineConfig, devices, firefox, webkit } from '@playwright/test';
import type { BrowserType, PlaywrightTestConfig } from '@playwright/test';

const port = Number(process.env.PLAYWRIGHT_PORT ?? 4173);
const baseURL = `http://127.0.0.1:${port}`;

function browserLaunchOptions(
  browser: BrowserType,
  environmentVariables: string[],
): { launchOptions?: { executablePath: string } } | undefined {
  const configuredPath = environmentVariables
    .map(environmentVariable => process.env[environmentVariable])
    .find(Boolean);

  if (configuredPath) {
    if (!existsSync(configuredPath)) {
      throw new Error(`Configured browser executable does not exist: ${configuredPath}`);
    }
    return { launchOptions: { executablePath: configuredPath } };
  }

  return existsSync(browser.executablePath()) ? {} : undefined;
}

const chromiumOptions = browserLaunchOptions(
  chromium,
  ['PLAYWRIGHT_CHROMIUM_EXECUTABLE'],
);
const firefoxOptions = browserLaunchOptions(
  firefox,
  ['PLAYWRIGHT_FIREFOX_EXECUTABLE'],
);
const webkitOptions = browserLaunchOptions(
  webkit,
  ['PLAYWRIGHT_WEBKIT_EXECUTABLE'],
);
const projects: NonNullable<PlaywrightTestConfig['projects']> = [];

if (chromiumOptions) {
  projects.push({
    name: 'chromium',
    testIgnore: '**/mobile-*.spec.ts',
    use: {
      ...devices['Desktop Chrome'],
      ...chromiumOptions,
    },
  });
  projects.push({
    name: 'mobile-chromium',
    testMatch: '**/mobile-*.spec.ts',
    use: {
      ...devices['Pixel 7'],
      ...chromiumOptions,
    },
  });
} else {
  throw new Error(
    'No Chromium executable is available. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE or install Playwright Chromium.',
  );
}

if (firefoxOptions) {
  projects.push({
    name: 'firefox',
    testIgnore: '**/mobile-*.spec.ts',
    use: {
      ...devices['Desktop Firefox'],
      ...firefoxOptions,
    },
  });
}

if (webkitOptions) {
  projects.push({
    name: 'webkit',
    testIgnore: '**/mobile-*.spec.ts',
    use: {
      ...devices['Desktop Safari'],
      ...webkitOptions,
    },
  });
}

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'line',
  use: {
    baseURL,
    storageState: {
      cookies: [],
      origins: [{
        origin: baseURL,
        localStorage: [
          { name: 'watermancer.concentrates-tour.v1', value: 'seen' },
          { name: 'watermancer.brewer-tour.v1', value: 'seen' },
          { name: 'watermancer.alchemist-tour.v1', value: 'seen' },
          { name: 'watermancer.watermancer-tour.v1', value: 'seen' },
          { name: 'watermancer.brewer-tour.update', value: '1' },
          { name: 'watermancer.alchemist-tour.update', value: '1' },
          { name: 'watermancer.watermancer-tour.update', value: '1' },
          { name: 'watermancer.mixer-tour.v1', value: 'seen' },
          { name: 'watermancer.lotus-tour.v1', value: 'seen' },
          { name: 'watermancer.phone-recipe-tour.v1', value: 'seen' },
          { name: 'watermancer.phone-lotus-tour.v1', value: 'seen' },
          // The first-visit dropper window is covered by its own test (dropper-calibration-window.spec.ts).
          { name: 'watermancer.dropper-calibration-prompt.v1', value: 'seen' },
          // Phone-sized specs test the full site; the phone studio has its own (mobile-phone-studio.spec.ts).
          { name: 'watermancer.phone-view.v1', value: 'full' },
          // Every What's new note counts as read; whats-new.spec.ts covers the card itself.
          { name: 'watermancer.whats-new.v1', value: '9999-12-31' },
        ],
      }],
    },
    acceptDownloads: true,
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: {
    // Same on Windows, macOS and Linux: the port and base path are passed as environment variables.
    command: 'pnpm run dev',
    env: { PORT: String(port), BASE_PATH: '/' },
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects,
});