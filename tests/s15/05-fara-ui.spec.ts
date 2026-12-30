import type { BrowserContext } from '@playwright/test';
import { test, expect } from '../fixtures/auth';
import { AccountPage } from '../pages/AccountPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';
import { EMPTY_STATE } from '../auth/fisiere';

const EIGHT_HOURS = 8 * 60 * 60 * 1000;
const TO_LOGIN = /login\.html\?next=cont\.html$/;

// Guard: without baseURL we do not know the cookie's domain
function hostOf(baseURL: string | undefined): string {
  if (!baseURL) {
    throw new Error('baseURL is missing from the project in the config');
  }
  return new URL(baseURL).hostname;
}

function newToken(): string {
  return `tt-test${Date.now().toString(36)}`;
}

async function putSession(
  context: BrowserContext,
  host: string,
  cookieToken: string,
  storedToken: string,
) {
  const createdAt = Date.now();
  const session = {
    email: DEMO_ACCOUNT.email,
    token: storedToken,
    createdAt,
    expiresAt: createdAt + EIGHT_HOURS,
  };

  await context.addCookies([
    { name: 'tt_session', value: cookieToken, domain: host, path: '/' },
  ]);
  // Runs before the page's scripts, on EVERY navigation
  await context.addInitScript((value) => {
    window.localStorage.setItem('tt-session', value);
  }, JSON.stringify(session));
}

// We start from zero: the session is only what we build
test.use({ storageState: EMPTY_STATE });

test('the session built in the test opens the account', async ({
  context,
  baseURL,
}) => {
  const token = newToken();
  await putSession(context, hostOf(baseURL), token, token);

  const account = new AccountPage(await context.newPage());
  await account.goto();

  await expect(account.page).toHaveURL(/cont\.html$/);
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
});

test('different tokens in cookie and localStorage go to login', async ({
  context,
  baseURL,
}) => {
  await putSession(context, hostOf(baseURL), newToken(), 'tt-other');

  const account = new AccountPage(await context.newPage());
  await account.goto();

  await expect(account.page).toHaveURL(TO_LOGIN);
});

test('after logout, the built session is no longer valid', async ({
  context,
  baseURL,
}) => {
  const token = newToken();
  await putSession(context, hostOf(baseURL), token, token);

  const account = new AccountPage(await context.newPage());
  await account.goto();
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

  await account.logout();
  await expect(account.page).toHaveURL(/login\.html$/);

  // The key comes back through addInitScript, but the cookie was deleted
  await account.goto();
  await expect(account.page).toHaveURL(TO_LOGIN);

  const cookies = await context.cookies();
  expect(cookies.map((c) => c.name)).not.toContain('tt_session');
});

test('an expired session sends you to the login page', async ({
  context,
  baseURL,
}) => {
  const token = newToken();
  const now = Date.now();
  const expired = {
    email: DEMO_ACCOUNT.email,
    token,
    createdAt: now - 9 * 60 * 60 * 1000,
    expiresAt: now - 60 * 60 * 1000,
  };

  await context.addCookies([
    {
      name: 'tt_session',
      value: token,
      domain: hostOf(baseURL),
      path: '/',
    },
  ]);
  await context.addInitScript((value) => {
    window.localStorage.setItem('tt-session', value);
  }, JSON.stringify(expired));

  const account = new AccountPage(await context.newPage());
  await account.goto();

  await expect(account.page).toHaveURL(TO_LOGIN);
});
