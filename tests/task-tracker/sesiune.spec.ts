import { test, expect } from '../fixtures/auth';
import { DEMO_ACCOUNT } from '../auth/cont-demo';

test.describe('Suite A – the session saved by setup', () => {
  test('the account opens directly, without a login form', async ({
    account,
  }) => {
    await expect(account.page).toHaveURL(/cont\.html$/);
    await expect(account.heading).toBeVisible();
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
  });

  test('the account shows when the session was created', async ({
    account,
  }) => {
    // The format comes from toLocaleString('ro-RO'): we check only digits
    await expect(account.sessionCreated).toBeVisible();
    await expect(account.sessionCreated).toHaveText(/\d/);
  });

  test('login.html sends you to the account with a valid session', async ({
    loginPage,
  }) => {
    await expect(loginPage.page).toHaveURL(/cont\.html$/);
    await expect(loginPage.emailInput).toBeHidden();
  });
});
