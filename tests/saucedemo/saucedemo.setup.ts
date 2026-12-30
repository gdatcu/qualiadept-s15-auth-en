import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../pages/saucedemo/LoginPage';
import { InventoryPage } from '../pages/saucedemo/InventoryPage';
import {
  SAUCE_STANDARD_FILE,
  SAUCE_PROBLEM_FILE,
} from '../auth/fisiere';

// PUBLIC password, shown on the SauceDemo login page
const SAUCE_PASSWORD = 'secret_sauce';

setup('log in to SauceDemo as standard_user', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  const inventory = await login.login('standard_user');

  // We save only after the inventory is on screen
  await expect(inventory.product('Sauce Labs Backpack')).toBeVisible();
  await page.context().storageState({ path: SAUCE_STANDARD_FILE });
});

setup('log in to SauceDemo as problem_user', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();

  // SauceUser from S13 does not include problem_user: we use the fields
  await login.username.fill('problem_user');
  await login.password.fill(SAUCE_PASSWORD);
  await login.loginButton.click();

  const inventory = new InventoryPage(page);
  await expect(inventory.firstItem).toBeVisible();
  await page.context().storageState({ path: SAUCE_PROBLEM_FILE });
});
