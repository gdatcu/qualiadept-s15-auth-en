import { defineConfig, devices } from '@playwright/test';
import { GLOBAL_FILE } from './tests/auth/fisiere';

const TASK_TRACKER_URL =
  process.env.BASE_URL ?? 'https://tasktracker.qualiadept.eu';
const TRACKER = {
  baseURL: TASK_TRACKER_URL,
  testIdAttribute: 'data-testid',
};

// globalSetup runs on EVERY run of this config
export default defineConfig({
  testDir: './tests/s15-global',
  globalSetup: './global-setup.ts',
  globalTeardown: './global-teardown.ts',
  reporter: 'list',
  projects: [
    {
      name: 'global-chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...TRACKER,
        storageState: GLOBAL_FILE,
      },
    },
  ],
});
