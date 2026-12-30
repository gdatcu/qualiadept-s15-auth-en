import { test, expect } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';
import { USER_FILE } from '../auth/fisiere';

// All tests in the file start from the session saved by the setup.
// TrackerLoginPage and TaskTrackerPage: used from 3.3 on.
test.use({ storageState: USER_FILE });

test.describe('3.1 the session saved by the setup project', () => {
  test('the account opens directly from the session', async ({ page }) => {
    const account = new AccountPage(page);
    await account.goto();

    await expect(page).toHaveURL(/cont\.html$/);
    await expect(account.heading).toBeVisible();
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
    await expect(account.sessionCreated).toBeVisible();
  });
});

test('the saved session has the tt_session cookie', async ({ context }) => {
  const cookies = await context.cookies();
  const names = cookies.map((cookie) => cookie.name);

  expect(names).toContain('tt_session');
});

test.describe('3.3 tests that start authenticated', () => {
  test('login.html with a session sends you to the account', async ({
    page,
  }) => {
    const login = new TrackerLoginPage(page);
    const account = new AccountPage(page);
    await login.goto();

    // Valid session: login.html does location.replace to the account
    await expect(page).toHaveURL(/cont\.html$/);
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
    await expect(login.emailInput).toHaveCount(0);
  });

  test('logging out changes only the test context', async ({
    page,
  }) => {
    const account = new AccountPage(page);
    const login = new TrackerLoginPage(page);
    await account.goto();
    await account.logout();

    await expect(page).toHaveURL(/login\.html$/);
    await expect(login.heading).toBeVisible();
  });

  test('every test starts authenticated again', async ({ page }) => {
    // No matter which test ran before or in parallel
    const account = new AccountPage(page);
    await account.goto();

    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
  });

  test('back to Task Tracker keeps the session', async ({ page }) => {
    const account = new AccountPage(page);
    const tracker = new TaskTrackerPage(page);
    await account.goto();
    await account.backLink.click();

    await expect(page).toHaveURL(/index\.html$/);
    await expect(tracker.rows).toHaveCount(5);

    // The session is still in localStorage and the cookie: account opens
    await account.goto();
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
  });
});

test('after logging out you log in again', async ({ page }) => {
  const account = new AccountPage(page);
  const login = new TrackerLoginPage(page);
  await account.goto();
  await account.logout();
  await expect(page).toHaveURL(/login\.html$/);

  // Without a session, the protected page asks for login and keeps next
  await account.goto();
  await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);

  await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
  await expect(page).toHaveURL(/cont\.html$/);
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
});
