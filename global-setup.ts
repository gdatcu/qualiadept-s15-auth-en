// global-setup.ts
import { chromium, type FullConfig } from '@playwright/test';
import { TrackerLoginPage } from './tests/pages/TrackerLoginPage';
import { DEMO_ACCOUNT } from './tests/auth/cont-demo';
import { GLOBAL_FILE } from './tests/auth/fisiere';

export default async function globalSetup(config: FullConfig) {
  const { baseURL } = config.projects[0].use;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ baseURL });
    const login = new TrackerLoginPage(page);
    await login.goto();
    await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
    await page.waitForURL(/cont\.html$/);
    await page.context().storageState({ path: GLOBAL_FILE });
  } finally {
    await browser.close();
  }
}
