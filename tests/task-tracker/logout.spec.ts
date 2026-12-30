import { test, expect } from '../fixtures/auth';
import { AccountPage } from '../pages/AccountPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';

// Without a session, cont.html sends you here
const TO_LOGIN = /login\.html\?next=cont\.html$/;

test.describe('Suite A – logout and visitor', () => {
  test('Deconectare leads to login.html, without the next param', async ({
    account,
  }) => {
    await account.logout();

    await expect(account.page).toHaveURL(/login\.html$/);
    await expect(account.heading).toBeHidden();
  });

  test('after logout, the account asks for the login again', async ({
    account,
  }) => {
    await account.logout();
    await expect(account.page).toHaveURL(/login\.html$/);

    await account.goto();
    await expect(account.page).toHaveURL(TO_LOGIN);
  });

  test('the visitor reaches login, the user stays in the account', async ({
    account,
    visitor,
  }) => {
    const visitorAccount = new AccountPage(visitor);
    await visitorAccount.goto();

    await expect(visitor).toHaveURL(TO_LOGIN);
    await expect(visitorAccount.heading).toBeHidden();
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
  });
});
