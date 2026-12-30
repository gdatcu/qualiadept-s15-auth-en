import { test, expect } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';

// The S15 starting point: every test logs in by itself.
// s15-exemple has no storageState, so every test starts
// from an empty context, without a session.
let account: AccountPage;

test.beforeEach(async ({ page }) => {
  const login = new TrackerLoginPage(page);
  account = new AccountPage(page);

  await login.goto();
  await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
  // ~1.2 s of checking, then the redirect to cont.html
  await expect(page).toHaveURL(/cont\.html$/);
});

test('the account shows the email of the demo user', async () => {
  await expect(account.heading).toBeVisible();
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
});

test('the account shows when the session was created', async () => {
  await expect(account.sessionCreated).not.toBeEmpty();
});

test('the Back link leads to the main page', async ({ page }) => {
  await expect(account.backLink).toHaveAttribute('href', 'index.html');
  await account.backLink.click();

  await expect(page).toHaveURL(/index\.html$/);
});

test('logging out takes you back to the login', async ({ page }) => {
  await account.logout();

  await expect(page).toHaveURL(/login\.html$/);
});

test('the account page has the correct title', async ({ page }) => {
  await expect(page).toHaveTitle('Contul meu – QA Task Tracker');
});
