import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/saucedemo/LoginPage';
import { InventoryPage } from '../pages/saucedemo/InventoryPage';
import { SAUCE_PROBLEM_FILE, EMPTY_STATE } from '../auth/fisiere';

test.describe('SauceDemo – the problem_user role', () => {
  test.use({ storageState: SAUCE_PROBLEM_FILE });

  test('problem_user goes straight into the inventory', async ({ page }) => {
    const inventory = new InventoryPage(page);
    await page.goto('/inventory.html');

    await expect(inventory.firstItem).toBeVisible();
    await expect(inventory.product('Sauce Labs Backpack')).toBeVisible();
  });

  test('the session cookie carries the name problem_user', async ({
    page,
    context,
  }) => {
    const inventory = new InventoryPage(page);
    await page.goto('/inventory.html');
    await expect(inventory.firstItem).toBeVisible();

    // We do not care about the cookie name; the value: check at run time
    const cookies = await context.cookies();
    const values = cookies.map((c) => c.value);
    expect(values).toContain('problem_user');
  });
});

test.describe('SauceDemo – without a session', () => {
  test.use({ storageState: EMPTY_STATE });

  test('the inventory without a session leaves you on login', async ({
    page,
  }) => {
    const login = new LoginPage(page);
    const inventory = new InventoryPage(page);
    await page.goto('/inventory.html');

    // The exact behaviour (redirect or message): check at run time
    await expect(login.loginButton).toBeVisible();
    await expect(inventory.items).toHaveCount(0);
  });

  test('locked_out_user cannot get in even with the right password', async ({
    page,
  }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.submit('locked_out_user');

    await expect(login.errorMessage).toBeVisible();
    await expect(login.loginButton).toBeVisible();
  });
});
