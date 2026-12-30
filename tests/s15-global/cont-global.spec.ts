import { test, expect } from '@playwright/test';
import { AccountPage } from '../pages/AccountPage';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';

// The session comes from globalSetup, through storageState in the config
test.describe('Task Tracker – session from globalSetup', () => {
  test('cont.html opens directly, without login', async ({ page }) => {
    const account = new AccountPage(page);
    await account.goto();

    await expect(page).toHaveURL(/cont\.html$/);
    await expect(account.heading).toBeVisible();
  });

  test('the account shows the demo account email', async ({ page }) => {
    const account = new AccountPage(page);
    await account.goto();

    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
    await expect(account.sessionCreated).not.toBeEmpty();
  });

  test('login.html redirects straight to the account', async ({ page }) => {
    const login = new TrackerLoginPage(page);
    const account = new AccountPage(page);
    await login.goto();

    await expect(page).toHaveURL(/cont\.html$/);
    await expect(account.heading).toBeVisible();
    await expect(login.submitButton).toBeHidden();
  });
});

import { GLOBAL_FILE } from '../auth/fisiere';

test('logging out affects only the test context', async ({
  page,
  browser,
  baseURL,
}) => {
  const account = new AccountPage(page);
  const login = new TrackerLoginPage(page);
  await account.goto();
  await account.logout();

  await expect(page).toHaveURL(/login\.html$/);
  await expect(login.heading).toBeVisible();

  // A new context, from the same file: the session is intact
  const otherContext = await browser.newContext({
    baseURL,
    storageState: GLOBAL_FILE,
  });
  const otherAccount = new AccountPage(await otherContext.newPage());
  await otherAccount.goto();
  await expect(otherAccount.email).toHaveText(DEMO_ACCOUNT.email);
  await otherContext.close();
});

test('the back link goes to Task Tracker and back', async ({ page }) => {
  const account = new AccountPage(page);
  await account.goto();
  await account.backLink.click();

  await expect(page).toHaveURL(/index\.html$/);

  await account.goto();
  await expect(page).toHaveURL(/cont\.html$/);
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
});

test('the loaded state has the cookie and tt-session key', async ({
  page,
  context,
}) => {
  const account = new AccountPage(page);
  await account.goto();
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

  const state = await context.storageState();
  const cookie = state.cookies.find((c) => c.name === 'tt_session');
  const entry = state.origins
    .flatMap((origin) => origin.localStorage)
    .find((item) => item.name === 'tt-session');

  expect(cookie, 'the tt_session cookie').toBeDefined();
  expect(cookie?.path).toBe('/');
  expect(entry, 'the tt-session key').toBeDefined();

  const session: { email: string; token: string } = JSON.parse(
    entry?.value ?? '{}',
  );
  expect(session.email).toBe(DEMO_ACCOUNT.email);
  expect(session.token).toBe(cookie?.value);
});
