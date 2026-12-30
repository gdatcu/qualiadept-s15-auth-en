import { test as base, expect } from '../fixtures/auth';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';
import { USER_FILE, EMPTY_STATE } from '../auth/fisiere';

type FinalFixtures = {
  trackerHere: () => Promise<TaskTrackerPage>;
};

// TaskTrackerPage on the current page, no navigation (you come via backLink)
const test = base.extend<FinalFixtures>({
  trackerHere: async ({ page }, use) => {
    const tracker = new TaskTrackerPage(page);
    // The Chaos pop-up appears on the main page 2–6 s after loading
    await page.addLocatorHandler(tracker.promoDismiss, async (button) => {
      await button.click();
    });
    await use(async () => {
      await tracker.spinner.waitFor({ state: 'hidden' });
      return tracker;
    });
  },
});

test.use({ storageState: USER_FILE });

test.describe('Ex 7 – grand finale, authenticated user', () => {
  test('Ex 7.1 – from the account to the list, two tasks, logout', async ({
    account,
    page,
    trackerHere,
  }) => {
    const first = `Final A ${Date.now()}`;
    const second = `Final B ${Date.now()}`;

    await test.step('I start authenticated in the account', async () => {
      await expect(account.heading).toBeVisible();
      await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
      await expect(account.sessionCreated).not.toBeEmpty();
    });

    const tracker = await test.step('I go to the list', async () => {
      await account.backLink.click();
      await expect(page).toHaveURL(/\/index\.html$/);
      return trackerHere();
    });

    await test.step('I add two tasks', async () => {
      await expect(tracker.rows).toHaveCount(5);
      await tracker.addTask(first, 'high');
      // The second addTask only after the first row has appeared
      await expect(tracker.taskRow(first)).toBeVisible();
      await tracker.addTask(second, 'low');
      await expect(tracker.taskRow(second)).toBeVisible();
      await expect(tracker.rows).toHaveCount(7);
    });

    await test.step('I log out of the account', async () => {
      await account.goto();
      await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
      await account.logout();
      await expect(page).toHaveURL(/\/login\.html$/);
    });

    await test.step('No session, the account asks for login', async () => {
      await account.goto();
      await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
    });
  });

  test('Ex 7.2 – the session from the file survives a logout', async ({
    account,
  }) => {
    await expect(account.heading).toBeVisible();
    await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
  });
});

test.describe('Ex 7 – visitor', () => {
  test.use({ storageState: EMPTY_STATE });

  test('Ex 7.3 – the visitor is sent from the account to login', async ({
    account,
    page,
  }) => {
    await expect(page).toHaveURL(/login\.html\?next=cont\.html$/);
    await expect(account.heading).toBeHidden();
  });
});
