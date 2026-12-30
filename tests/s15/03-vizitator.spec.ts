import { test, expect } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';
import { EMPTY_STATE } from '../auth/fisiere';

// The file chooses its own state: visitor, without a session.
// DEMO_ACCOUNT: used from 3.3 on.
test.use({ storageState: EMPTY_STATE });

test.describe('3.2 visitor without a session', () => {
  test('cont.html sends the visitor to login', async ({ page }) => {
    const account = new AccountPage(page);
    const login = new TrackerLoginPage(page);
    await account.goto();

    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
    await expect(login.heading).toBeVisible();
    await expect(login.demoCredentials).toBeVisible();
  });
});

test('login through the form opens the account', async ({ page }) => {
  const login = new TrackerLoginPage(page);
  const account = new AccountPage(page);
  await login.goto();
  await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);

  // The new session exists only in this test's context
  await expect(page).toHaveURL(/cont\.html$/);
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
});
