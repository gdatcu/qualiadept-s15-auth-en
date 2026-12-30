import { test, expect } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';
import { USER_FILE, EMPTY_STATE } from '../auth/fisiere';

// The setup project writes USER_FILE (ch. 3); s15-exemple depends on it

test.describe('start with the session from setup', () => {
  test.use({ storageState: USER_FILE });

  test('cont.html opens directly, without login', async ({ page }) => {
    const account = new AccountPage(page);
    await account.goto();

    await expect(page).toHaveURL(/cont\.html$/);
    await expect(account.heading).toBeVisible();
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
  });

  test('logout breaks only this test\'s copy', async ({ page }) => {
    const account = new AccountPage(page);
    await account.goto();
    await account.logout();
    await expect(page).toHaveURL(/login\.html$/);

    // In THIS context the session is gone; the file stays untouched
    await account.goto();
    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
  });
});

test('new context from USER_FILE, with explicit baseURL', async ({
  page,
  browser,
  baseURL,
}) => {
  // The default page: s15-exemple has no storageState on the project
  const visitorAccount = new AccountPage(page);
  await visitorAccount.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);

  const context = await browser.newContext({
    baseURL,
    storageState: USER_FILE,
  });
  const newPage = await context.newPage();
  const account = new AccountPage(newPage);
  await account.goto();

  await expect(newPage).toHaveURL(/cont\.html$/);
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
  await context.close();
});

test.describe('visitor with an empty state', () => {
  test.use({ storageState: EMPTY_STATE });

  test('cont.html sends the visitor to login', async ({ page }) => {
    const account = new AccountPage(page);
    const login = new TrackerLoginPage(page);
    await account.goto();

    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
    await expect(login.heading).toBeVisible();
    await expect(login.demoCredentials).toBeVisible();
  });

  test('the visitor has no session cookie', async ({
    page,
    context,
  }) => {
    const login = new TrackerLoginPage(page);
    await login.goto();
    await expect(login.emailInput).toBeVisible();

    const cookies = await context.cookies();
    const names = cookies.map((c) => c.name);
    expect(names).not.toContain('tt_session');
  });
});

test.describe('visitor who logs in by himself', () => {
  test.use({ storageState: EMPTY_STATE });

  test('the visitor logs in only in his own context', async ({
    page,
    context,
  }) => {
    const login = new TrackerLoginPage(page);
    const account = new AccountPage(page);
    await login.goto();
    await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);

    await expect(page).toHaveURL(/cont\.html$/);
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

    const cookies = await context.cookies();
    const names = cookies.map((c) => c.name);
    expect(names).toContain('tt_session');
  });
});

test.describe('read the session without page.evaluate', () => {
  test.use({ storageState: USER_FILE });

  test('the cookie and localStorage carry the same token', async ({
    page,
    context,
  }) => {
    const account = new AccountPage(page);
    await account.goto();
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

    const cookies = await context.cookies();
    const cookie = cookies.find((c) => c.name === 'tt_session');
    const raw = await page.localStorage.getItem('tt-session');
    expect(raw).not.toBeNull();

    const session = JSON.parse(raw ?? '{}') as { token: string };
    expect(cookie?.value).toBe(session.token);
    expect(cookie?.httpOnly).toBe(false);
  });
});

import fs from 'node:fs';

type SavedCookie = { name: string; expires: number };

test('the USER_FILE cookie expires within 8 hours', async () => {
  const text = fs.readFileSync(USER_FILE, 'utf-8');
  const state = JSON.parse(text) as { cookies: SavedCookie[] };
  const cookie = state.cookies.find((c) => c.name === 'tt_session');

  // expires is in seconds (Unix), Date.now() in milliseconds
  const now = Date.now() / 1000;
  expect(cookie?.expires).toBeGreaterThan(now);
  expect(cookie?.expires).toBeLessThanOrEqual(now + 8 * 60 * 60);
});
