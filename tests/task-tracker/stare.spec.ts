import { test, expect } from '../fixtures/auth';
import { DEMO_ACCOUNT } from '../auth/cont-demo';

type SavedSession = { email: string; token: string };

test.describe('Suite A – cookie and localStorage from user.json', () => {
  test('the context starts with the tt_session cookie', async ({
    account,
    context,
  }) => {
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

    const cookies = await context.cookies();
    const cookie = cookies.find((c) => c.name === 'tt_session');

    expect(cookie).toBeDefined();
    expect(cookie?.path).toBe('/');
    expect(cookie?.value).toMatch(/^tt-/);
  });

  test('the localStorage token is the same as the cookie one', async ({
    account,
    context,
  }) => {
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

    const cookies = await context.cookies();
    const cookie = cookies.find((c) => c.name === 'tt_session');
    const json = await account.page.localStorage.getItem('tt-session');
    const session: SavedSession = JSON.parse(json ?? '{}');

    expect(session.email).toBe(DEMO_ACCOUNT.email);
    expect(session.token).toBe(cookie?.value);
  });

  test('logging out deletes the cookie and the tt-session key', async ({
    account,
    context,
  }) => {
    await account.logout();
    await expect(account.page).toHaveURL(/login\.html$/);

    const cookies = await context.cookies();
    const names = cookies.map((c) => c.name);
    const json = await account.page.localStorage.getItem('tt-session');

    expect(names).not.toContain('tt_session');
    expect(json).toBeNull();
  });
});
