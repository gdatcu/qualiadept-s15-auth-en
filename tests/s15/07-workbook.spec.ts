import { test, expect } from '../fixtures/auth';
import { DEMO_ACCOUNT } from '../auth/cont-demo';

test('Ex 1 – a login through the form takes at least 1.2 s', async ({
  loginPage,
  page,
}, testInfo) => {
  const start = Date.now();
  await loginPage.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
  await expect(page).toHaveURL(/\/cont\.html$/);
  const duration = Date.now() - start;

  testInfo.annotations.push({
    type: 'login duration',
    description: `${duration} ms`,
  });
  expect(duration).toBeGreaterThanOrEqual(1200);
});

import { AccountPage } from '../pages/AccountPage';

test('Ex 2 – the saved state opens the account in a new context', async ({
  loginPage,
  page,
  browser,
  baseURL,
}, testInfo) => {
  const filePath = testInfo.outputPath('state.json');

  await loginPage.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
  await expect(page).toHaveURL(/\/cont\.html$/);
  await page.context().storageState({ path: filePath });

  const context = await browser.newContext({
    baseURL,
    storageState: filePath,
  });
  const newPage = await context.newPage();
  const account = new AccountPage(newPage);

  await account.goto();
  await expect(newPage).toHaveURL(/\/cont\.html$/);
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
  await context.close();
});

import { USER_FILE, EMPTY_STATE } from '../auth/fisiere';

test.describe('Ex 4 – authenticated user', () => {
  test.use({ storageState: USER_FILE });

  test('Ex 4 – the user lands in the account', async ({ account }) => {
    await expect(account.heading).toBeVisible();
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
    await expect(account.sessionCreated).not.toBeEmpty();
  });

  test('Ex 4 – the cookie and localStorage hold the same token', async ({
    account,
    context,
  }) => {
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

    const cookies = await context.cookies();
    const cookie = cookies.find((c) => c.name === 'tt_session');
    const json = await account.page.localStorage.getItem('tt-session');
    const session: { token: string } = JSON.parse(json ?? '{}');

    expect(session.token).toMatch(/^tt-/);
    expect(cookie?.value).toBe(session.token);
    expect(cookie?.path).toBe('/');
  });
});

test.describe('Ex 4 – visitor without a session', () => {
  test.use({ storageState: EMPTY_STATE });

  test('Ex 4 – the visitor is sent from the account to login', async ({
    account,
    page,
  }) => {
    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
    await expect(account.heading).toBeHidden();
  });

  test('Ex 4 – the visitor logs in from the form', async ({
    loginPage,
    page,
  }) => {
    await expect(loginPage.heading).toBeVisible();
    await loginPage.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
    await expect(page).toHaveURL(/\/cont\.html$/);
    await expect(page).toHaveTitle('Contul meu – QA Task Tracker');
  });
});

test.describe('Ex 5 – broken state', () => {
  test.use({ storageState: USER_FILE });

  test('Ex 5 – another token in the cookie sends you to login', async ({
    account,
    context,
    page,
    baseURL,
  }) => {
    if (!baseURL) throw new Error('baseURL is missing in the config');

    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

    await context.addCookies([
      {
        name: 'tt_session',
        value: 'tt-fake-token',
        domain: new URL(baseURL).hostname,
        path: '/',
      },
    ]);
    await account.goto();

    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
  });

  test('Ex 5 – without the cookie, localStorage alone is not enough', async ({
    account,
    context,
    page,
  }) => {
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

    await context.clearCookies();
    await account.goto();

    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
  });
});

import { TrackerLoginPage } from '../pages/TrackerLoginPage';

test.describe('Ex 6 – two roles in the same test', () => {
  test.use({ storageState: USER_FILE });

  test('Ex 6 – the user and the visitor do not mix', async ({
    account,
    visitor,
  }) => {
    const visitorAccount = new AccountPage(visitor);
    const visitorLogin = new TrackerLoginPage(visitor);

    await test.step('The user is in the account', async () => {
      await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
    });

    await test.step('The visitor is sent to login', async () => {
      await visitorAccount.goto();
      await expect(visitor).toHaveURL(/login\.html\?next=cont\.html$/);
      await expect(visitorLogin.heading).toBeVisible();
      await expect(visitorLogin.demoCredentials).toBeVisible();
    });

    await test.step('The visitor has no session cookie', async () => {
      const cookies = await visitor.context().cookies();
      const session = cookies.find((c) => c.name === 'tt_session');
      expect(session).toBeUndefined();
    });

    await test.step('The user still has their session', async () => {
      await account.goto();
      await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
    });
  });
});
