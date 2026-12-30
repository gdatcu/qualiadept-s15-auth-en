import { test, expect } from '../fixtures/auth-worker';
import { DEMO_ACCOUNT } from '../auth/cont-demo';

// No test.use: storageState comes from workerStorageState
test.describe('5.3 one session per worker', () => {
  for (const nr of [1, 2, 3, 4]) {
    test(`test ${nr} starts from the worker's session`, async ({
      account,
      workerStorageState,
    }) => {
      const id = test.info().parallelIndex;
      console.log(`Test ${nr}: parallelIndex ${id}`);

      expect(workerStorageState).toContain(`worker-${id}.json`);
      await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
    });
  }
});

test('logging out does not break the worker\'s saved session', async ({
  account,
}) => {
  await account.logout();

  await expect(account.page).toHaveURL(/login\.html$/);
  await expect(account.heading).toBeHidden();
});
