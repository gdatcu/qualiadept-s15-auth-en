import { test, expect } from '@playwright/test';
import { AccountPage } from '../pages/AccountPage';
import { USER_FILE } from '../auth/fisiere';

// Every test breaks its own COPY differently; USER_FILE stays untouched
test.use({ storageState: USER_FILE });

function host(baseURL: string | undefined): string {
  if (!baseURL) throw new Error('baseURL is missing in the config');
  return new URL(baseURL).hostname;
}

test('only localStorage, no cookie: back to login', async ({
  page,
  context,
}) => {
  await context.clearCookies();

  const account = new AccountPage(page);
  await account.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});

test('only the cookie, no localStorage: back to login', async ({
  page,
}) => {
  const account = new AccountPage(page);
  await account.goto();
  await expect(account.email).toBeVisible();

  // The page is already on the app's origin: we delete the key there
  await page.evaluate(() => {
    window.localStorage.removeItem('tt-session');
  });
  await account.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});

test('different token in the cookie: back to login', async ({
  page,
  context,
  baseURL,
}) => {
  // First we delete the good cookie, so two with the same name don't remain
  await context.clearCookies();
  await context.addCookies([
    {
      name: 'tt_session',
      value: 'tt-wrong-token',
      domain: host(baseURL),
      path: '/',
    },
  ]);

  const account = new AccountPage(page);
  await account.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});

test('expired session: back to login', async ({ page, context }) => {
  // Runs in the page before its own scripts, on every navigation
  await context.addInitScript(() => {
    const raw = window.localStorage.getItem('tt-session');
    if (raw === null) return;
    const session: { createdAt: unknown; expiresAt: unknown } =
      JSON.parse(raw);
    // createdAt is in the past, so the session has already expired
    session.expiresAt = session.createdAt;
    window.localStorage.setItem('tt-session', JSON.stringify(session));
  });

  const account = new AccountPage(page);
  await account.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});

test('broken JSON in localStorage: back to login', async ({
  page,
}) => {
  const account = new AccountPage(page);
  await account.goto();
  await expect(account.email).toBeVisible();

  await page.evaluate(() => {
    window.localStorage.setItem('tt-session', 'not-json');
  });
  await account.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});

test('half states built as objects', async ({
  context,
  browser,
  baseURL,
}) => {
  const state = await context.storageState();
  const halves = {
    'cookies only': { ...state, origins: [] },
    'origins only': { ...state, cookies: [] },
  };

  for (const [label, half] of Object.entries(halves)) {
    const otherContext = await browser.newContext({
      baseURL,
      storageState: half,
    });
    const newPage = await otherContext.newPage();
    await new AccountPage(newPage).goto();

    await expect(newPage, label).toHaveURL(
      /login\.html\?next=cont\.html$/,
    );
    await otherContext.close();
  }
});

import type { Browser } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';
import { EMPTY_STATE } from '../auth/fisiere';

async function newSession(browser: Browser, baseURL?: string) {
  const context = await browser.newContext({
    baseURL,
    storageState: EMPTY_STATE,
  });
  const newPage = await context.newPage();
  const login = new TrackerLoginPage(newPage);
  await login.goto();
  await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
  await expect(newPage).toHaveURL(/cont\.html$/);

  const state = await context.storageState();
  await context.close();
  return state;
}

test('cookie from A and localStorage from B', async ({
  browser,
  baseURL,
}) => {
  const a = await newSession(browser, baseURL);
  const b = await newSession(browser, baseURL);

  const tokenA = a.cookies.find((c) => c.name === 'tt_session')?.value;
  const tokenB = b.cookies.find((c) => c.name === 'tt_session')?.value;
  expect(tokenA).toBeDefined();
  expect(tokenA).not.toBe(tokenB);

  const mix = { cookies: a.cookies, origins: b.origins };
  const context = await browser.newContext({
    baseURL,
    storageState: mix,
  });
  const newPage = await context.newPage();
  await new AccountPage(newPage).goto();

  await expect(newPage).toHaveURL(/login\.html\?next=cont\.html$/);
  await context.close();
});
