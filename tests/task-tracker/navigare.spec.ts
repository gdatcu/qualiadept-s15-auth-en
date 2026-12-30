import { test, expect } from '../fixtures/auth';
import { AccountPage } from '../pages/AccountPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';

test.describe('Suite A – navigation between list and account', () => {
  test('from the account, the back link leads to the task list', async ({
    tracker,
  }) => {
    const account = new AccountPage(tracker.page);
    await account.goto();
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

    await account.backLink.click();
    await expect(tracker.page).toHaveURL(/index\.html$/);
    await expect(tracker.rows).toHaveCount(5);
  });

  test('the session stays valid after returning from the account', async ({
    tracker,
  }) => {
    const account = new AccountPage(tracker.page);
    await account.goto();
    await account.backLink.click();
    await expect(tracker.rows).toHaveCount(5);

    await account.goto();
    await expect(account.page).toHaveURL(/cont\.html$/);
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
  });

  test('reloading the account keeps the user', async ({
    account,
  }) => {
    await account.page.reload();

    await expect(account.page).toHaveURL(/cont\.html$/);
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
  });
});
