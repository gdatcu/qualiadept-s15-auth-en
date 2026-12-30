import { test, expect, type Page } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';

// The same steps as in the setup: log in, then wait for the account page
async function logIntoAccount(page: Page) {
  const login = new TrackerLoginPage(page);
  await login.goto();
  await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
  await expect(page).toHaveURL(/cont\.html$/);
}

test('save the state to a file and reuse it', async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  await logIntoAccount(page);
  const account = new AccountPage(page);
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

  // A temporary file, only for this test (under test-results/)
  const filePath = testInfo.outputPath('state.json');
  await page.context().storageState({ path: filePath });

  const context = await browser.newContext({
    baseURL,
    storageState: filePath,
  });
  const newPage = await context.newPage();
  const newAccount = new AccountPage(newPage);
  await newAccount.goto();

  await expect(newPage).toHaveURL(/cont\.html$/);
  await expect(newAccount.email).toHaveText(DEMO_ACCOUNT.email);
  await context.close();
});

test('storageState without path returns an object', async ({
  page,
  browser,
  baseURL,
}) => {
  await logIntoAccount(page);

  const state = await page.context().storageState();
  const cookieName = state.cookies.map((c) => c.name);
  expect(cookieName).toContain('tt_session');

  const context = await browser.newContext({ baseURL, storageState: state });
  const newPage = await context.newPage();
  const account = new AccountPage(newPage);
  await account.goto();

  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
  await context.close();
});

test('two new contexts start from the same file', async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  await logIntoAccount(page);
  const filePath = testInfo.outputPath('shared-session.json');
  await page.context().storageState({ path: filePath });

  for (const label of ['first', 'second']) {
    const context = await browser.newContext({
      baseURL,
      storageState: filePath,
    });
    const newPage = await context.newPage();
    const account = new AccountPage(newPage);
    await account.goto();

    await expect(newPage, `Context ${label}`).toHaveURL(/cont\.html$/);
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
    await context.close();
  }
});

type TTSession = { email: string; token: string };

function originOf(baseURL: string | undefined): string {
  if (!baseURL) throw new Error('baseURL is missing in the config');
  return new URL(baseURL).origin;
}

test('the snapshot has the cookie and the session key', async ({
  page,
  baseURL,
}) => {
  await logIntoAccount(page);
  const state = await page.context().storageState();

  const cookie = state.cookies.find((c) => c.name === 'tt_session');
  expect(cookie?.path).toBe('/');
  expect(cookie?.httpOnly).toBe(false);

  const app = state.origins.find((o) => o.origin === originOf(baseURL));
  const entry = app?.localStorage.find(
    (i) => i.name === 'tt-session',
  );
  expect(entry).toBeDefined();

  const session = JSON.parse(entry?.value ?? '{}') as TTSession;
  expect(session.email).toBe(DEMO_ACCOUNT.email);
  expect(cookie?.value).toBe(session.token);
});

test('the localStorage value is a complete JSON', async ({
  page,
  baseURL,
}) => {
  await logIntoAccount(page);
  const state = await page.context().storageState();

  const entry = state.origins
    .find((o) => o.origin === originOf(baseURL))
    ?.localStorage.find((i) => i.name === 'tt-session');
  const session = JSON.parse(entry?.value ?? '{}') as TTSession;

  expect(Object.keys(session)).toEqual(
    expect.arrayContaining(['email', 'token', 'createdAt', 'expiresAt']),
  );
  expect(session.token).toMatch(/^tt-/);

  const cookie = state.cookies.find((c) => c.name === 'tt_session');
  expect(cookie?.sameSite).toBe('Lax');
});
