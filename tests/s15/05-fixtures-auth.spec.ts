import { test, expect } from '../fixtures/auth';
import { AccountPage } from '../pages/AccountPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';
import { USER_FILE, EMPTY_STATE } from '../auth/fisiere';

// By default, the tests in this file start with the session saved by setup
test.use({ storageState: USER_FILE });

test('the account opens directly with the saved session', async ({
  account,
}) => {
  await expect(account.page).toHaveURL(/cont\.html$/);
  await expect(account.heading).toBeVisible();
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
});

test('login.html sends you to the account if you have a session', async ({
  loginPage,
}) => {
  await expect(loginPage.page).toHaveURL(/cont\.html$/);
  await expect(loginPage.emailInput).toBeHidden();
});

// The order is explicit: accountAfterTracker depends on tracker
const orderedTest = test.extend<{ accountAfterTracker: AccountPage }>({
  accountAfterTracker: async ({ tracker }, use) => {
    const account = new AccountPage(tracker.page);
    await account.goto();
    await use(account);
  },
});

orderedTest('home page, then the account, on the same page', async ({
  tracker,
  accountAfterTracker,
}) => {
  await expect(accountAfterTracker.email).toHaveText(DEMO_ACCOUNT.email);

  await accountAfterTracker.backLink.click();
  await expect(tracker.page).toHaveURL(/index\.html$/);
  await expect(tracker.rows).toHaveCount(5);
});

test.describe('5.1 without a session: the login form', () => {
  test.use({ storageState: EMPTY_STATE });

  test('a wrong password shows the error message', async ({
    loginPage,
  }) => {
    await loginPage.login(DEMO_ACCOUNT.email, 'wrong-password');

    await expect(loginPage.errorMessage).toHaveText(
      'Email sau parolă greșită.',
    );
    await expect(loginPage.page).toHaveURL(/login\.html$/);
    await expect(loginPage.submitButton).toBeEnabled();
  });

  test('a successful login leads to the user account', async ({
    loginPage,
  }) => {
    await loginPage.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);

    const account = new AccountPage(loginPage.page);
    await expect(loginPage.page).toHaveURL(/cont\.html$/);
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
  });
});

test.describe('5.1 exercise: the email with spaces', () => {
  test.use({ storageState: EMPTY_STATE });

  test('an email with spaces around it is accepted', async ({ loginPage }) => {
    await loginPage.login(`  ${DEMO_ACCOUNT.email}  `, DEMO_ACCOUNT.password);

    const account = new AccountPage(loginPage.page);
    await expect(loginPage.page).toHaveURL(/cont\.html$/);
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
  });
});

test('logging out of the account leads to the login page', async ({
  account,
}) => {
  await account.logout();

  await expect(account.page).toHaveURL(/login\.html$/);
  await expect(account.heading).toBeHidden();
});
