import fs from 'node:fs';
import path from 'node:path';
import { test as base, expect } from './auth';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { DEMO_ACCOUNT } from '../auth/cont-demo';

type AuthWorker = { workerStorageState: string };

export const test = base.extend<{}, AuthWorker>({
  // Every test in the worker starts from the worker's session
  storageState: ({ workerStorageState }, use) => use(workerStorageState),

  workerStorageState: [
    async ({ browser }, use, workerInfo) => {
      const id = workerInfo.parallelIndex;
      const file = path.resolve(
        workerInfo.project.outputDir,
        `.auth/worker-${id}.json`,
      );

      if (fs.existsSync(file)) {
        await use(file);
        return;
      }

      // Log in in a clean context, without the project's session
      const page = await browser.newPage({
        storageState: undefined,
        baseURL: workerInfo.project.use.baseURL,
      });
      const login = new TrackerLoginPage(page);
      await login.goto();
      await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
      await page.waitForURL(/cont\.html$/);
      await page.context().storageState({ path: file });
      await page.close();

      await use(file);
    },
    { scope: 'worker' },
  ],
});

export { expect };
