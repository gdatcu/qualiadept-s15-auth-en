import type { Page } from '@playwright/test';
import { test as base, expect } from './tracker';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { EMPTY_STATE } from '../auth/fisiere';

type AuthFixtures = {
  loginPage: TrackerLoginPage;
  account: AccountPage;
  visitor: Page;
};

export const test = base.extend<AuthFixtures>({
  // For tests WITHOUT a session: with one, login.html sends you to the account
  loginPage: async ({ page }, use) => {
    const login = new TrackerLoginPage(page);
    await login.goto();
    await use(login);
  },

  // For tests WITH a session (storageState from the project or from test.use)
  account: async ({ page }, use) => {
    const account = new AccountPage(page);
    await account.goto();
    await use(account);
  },

  // A second user, without a session, in the same test
  visitor: async ({ browser, baseURL }, use) => {
    const context = await browser.newContext({
      baseURL,
      storageState: EMPTY_STATE,
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
});

export { expect };
