import { test, expect } from '../fixtures/auth';
import { AccountPage } from '../pages/AccountPage';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';
import { USER_FILE, EMPTY_STATE } from '../auth/fisiere';

// Without a session, cont.html sends you here
const TO_LOGIN = /login\.html\?next=cont\.html$/;

// The user (page, and so account too) starts from user.json
test.use({ storageState: USER_FILE });

test('the user sees the account, the visitor gets the login', async ({
  account,
  visitor,
}) => {
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

  const visitorAccount = new AccountPage(visitor);
  await visitorAccount.goto();

  const visitorLogin = new TrackerLoginPage(visitor);
  await expect(visitor).toHaveURL(TO_LOGIN);
  await expect(visitorLogin.heading).toBeVisible();
});

test('two contexts created explicitly, each with its state', async ({
  browser,
  baseURL,
}) => {
  // browser.newContext() does not inherit use: you pass baseURL and state
  const userContext = await browser.newContext({
    baseURL,
    storageState: USER_FILE,
  });
  const visitorContext = await browser.newContext({
    baseURL,
    storageState: EMPTY_STATE,
  });

  try {
    const user = new AccountPage(await userContext.newPage());
    const visitor = new AccountPage(await visitorContext.newPage());

    await user.goto();
    await visitor.goto();

    await expect(user.email).toHaveText(DEMO_ACCOUNT.email);
    await expect(visitor.page).toHaveURL(TO_LOGIN);
  } finally {
    await userContext.close();
    await visitorContext.close();
  }
});

test('the visitor logging out does not affect the user', async ({
  account,
  visitor,
}) => {
  const login = new TrackerLoginPage(visitor);
  await login.goto();
  await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);

  const visitorAccount = new AccountPage(visitor);
  await expect(visitor).toHaveURL(/cont\.html$/);
  await expect(visitorAccount.email).toHaveText(DEMO_ACCOUNT.email);

  await visitorAccount.logout();
  await expect(visitor).toHaveURL(/login\.html$/);

  await account.goto();
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
});
