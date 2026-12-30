import { test, expect, type Page, type Locator } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
// Used from 1.3 on (the map of the authentication pages)
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';

test.describe('Isolated contexts: every test has its own browser', () => {
  test('test 1 writes a cookie of its own', async ({
    page,
    context,
  }) => {
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    await context.addCookies([
      { name: 'demo_s15', value: 'test-1', url: page.url() },
    ]);
    const cookies = await context.cookies();

    expect(cookies.map((c) => c.name)).toContain('demo_s15');
  });

  test('test 2 does not see the cookie of test 1', async ({
    page,
    context,
  }) => {
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    const cookies = await context.cookies();

    expect(cookies.map((c) => c.name)).not.toContain('demo_s15');
  });
});

test.describe('Isolation: localStorage does not pass between tests', () => {
  test('test 3 writes a key to localStorage', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    await page.evaluate(() => localStorage.setItem('demo-s15', 'test-3'));
    const value = await page.evaluate(() =>
      localStorage.getItem('demo-s15'),
    );

    expect(value).toBe('test-3');
  });

  test('test 4 does not find the key of test 3', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    const value = await page.evaluate(() =>
      localStorage.getItem('demo-s15'),
    );

    expect(value).toBeNull();
  });
});

// Local extension (only in this file): during the check,
// the login button changes its name to "Se verifică..."
class LoginWithCheck extends TrackerLoginPage {
  readonly checkingButton: Locator;

  constructor(page: Page) {
    super(page);
    this.checkingButton = page.getByRole('button', {
      name: 'Se verifică...',
    });
  }
}

test.describe('The authentication map in Task Tracker v1.3', () => {
  test('login.html shows the form and the demo account', async ({
    page,
  }) => {
    const login = new TrackerLoginPage(page);
    await login.goto();

    await expect(page).toHaveTitle('Autentificare – QA Task Tracker');
    await expect(login.heading).toBeVisible();
    await expect(login.demoCredentials).toContainText(DEMO_ACCOUNT.email);
    await expect(login.emailInput).toBeEditable();
    await expect(login.passwordInput).toBeEditable();
    await expect(login.submitButton).toBeEnabled();
    await expect(login.errorMessage).toBeHidden();
  });

  test('a wrong password shows the error alert', async ({ page }) => {
    const login = new TrackerLoginPage(page);
    await login.goto();
    await login.login(DEMO_ACCOUNT.email, 'wrong-password');

    await expect(login.errorMessage).toHaveText(
      'Email sau parolă greșită.',
    );
    await expect(login.submitButton).toBeEnabled();
    await expect(page).toHaveURL(/login\.html$/);
  });

  test('the button shows Se verifică during the check', async ({
    page,
  }) => {
    const login = new LoginWithCheck(page);
    await login.goto();
    await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);

    // The ~1.2 s check: the button is disabled, with another name
    await expect(login.checkingButton).toBeDisabled();
    await expect(page).toHaveURL(/cont\.html$/);
  });

  test('cont.html without a session sends you to login', async ({
    page,
  }) => {
    const account = new AccountPage(page);
    const login = new TrackerLoginPage(page);
    await account.goto();

    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
    await expect(login.heading).toBeVisible();
  });

  test('a successful login leads to the account and email', async ({
    page,
  }) => {
    const login = new TrackerLoginPage(page);
    const account = new AccountPage(page);
    await login.goto();
    await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);

    await expect(page).toHaveURL(/cont\.html$/);
    await expect(account.heading).toBeVisible();
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
    await expect(account.sessionCreated).not.toBeEmpty();
  });

  test('next=index.html leads to the main page', async ({ page }) => {
    const login = new TrackerLoginPage(page);
    const tracker = new TaskTrackerPage(page);
    await page.goto('/login.html?next=index.html');
    await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);

    await expect(page).toHaveURL(/index\.html$/);
    await expect(tracker.rows).toHaveCount(5);
  });

  test('logging out deletes the session, opens login', async ({
    page,
  }) => {
    const login = new TrackerLoginPage(page);
    const account = new AccountPage(page);
    await login.goto();
    await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

    await account.logout();
    await expect(page).toHaveURL(/login\.html$/);
    await expect(login.heading).toBeVisible();

    // The session is gone: the account asks for a login again
    await account.goto();
    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
  });
});

test('an email with spaces around it is accepted', async ({ page }) => {
  const login = new TrackerLoginPage(page);
  const account = new AccountPage(page);
  await login.goto();
  await login.login(`  ${DEMO_ACCOUNT.email}  `, DEMO_ACCOUNT.password);

  await expect(page).toHaveURL(/cont\.html$/);
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
});

test.describe('Where the Task Tracker session lives', () => {
  test('the cookie and localStorage have the same token', async ({
    page,
    context,
  }) => {
    const login = new TrackerLoginPage(page);
    await login.goto();
    await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
    await expect(page).toHaveURL(/cont\.html$/);

    const cookies = await context.cookies();
    const cookie = cookies.find((c) => c.name === 'tt_session');
    const raw = await page.evaluate(() =>
      localStorage.getItem('tt-session'),
    );
    const session: { email: string; token: string } = JSON.parse(
      raw ?? '{}',
    );

    expect(cookie?.value).toMatch(/^tt-/);
    expect(cookie?.httpOnly).toBe(false);
    expect(session.email).toBe(DEMO_ACCOUNT.email);
    expect(session.token).toBe(cookie?.value);
  });

  test('without the cookie, the account asks for login', async ({
    page,
    context,
  }) => {
    const login = new TrackerLoginPage(page);
    const account = new AccountPage(page);
    await login.goto();
    await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

    // localStorage stays, but the cookie disappears
    await context.clearCookies();
    await account.goto();

    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
  });
});

test('without localStorage, the account asks for login', async ({
  page,
}) => {
  const login = new TrackerLoginPage(page);
  const account = new AccountPage(page);
  await login.goto();
  await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

  // The cookie stays, but the session JSON disappears
  await page.evaluate(() => localStorage.removeItem('tt-session'));
  await account.goto();

  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});

test('the empty form gets the error after the check', async ({
  page,
}) => {
  const login = new LoginWithCheck(page);
  await login.goto();
  await login.submitButton.click();

  await expect(login.checkingButton).toBeDisabled();
  await expect(login.errorMessage).toHaveText('Email sau parolă greșită.');
  await expect(login.submitButton).toBeEnabled();
  await expect(page).toHaveURL(/login\.html$/);
});

test('a foreign next is ignored after login', async ({ page }) => {
  const login = new TrackerLoginPage(page);
  await page.goto('/login.html?next=//example.com');
  await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);

  await expect(page).toHaveURL(/cont\.html$/);
});

test('with a valid session, login.html jumps to account', async ({
  page,
}) => {
  const login = new TrackerLoginPage(page);
  const account = new AccountPage(page);
  await login.goto();
  await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
  await expect(page).toHaveURL(/cont\.html$/);

  await login.goto();

  await expect(page).toHaveURL(/cont\.html$/);
  await expect(account.heading).toBeVisible();
  await expect(login.emailInput).toBeHidden();
});

test('a different token in the cookie invalidates it', async ({
  page,
  context,
}) => {
  const login = new TrackerLoginPage(page);
  const account = new AccountPage(page);
  await login.goto();
  await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

  // localStorage stays; the cookie gets another token
  await context.clearCookies();
  await context.addCookies([
    { name: 'tt_session', value: 'tt-fake', url: page.url() },
  ]);
  await account.goto();

  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
});
