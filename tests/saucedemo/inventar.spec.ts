import { test, expect } from '@playwright/test';
import { InventoryPage } from '../pages/saucedemo/InventoryPage';

test.describe('SauceDemo – inventory with the standard_user session', () => {
  let inventory: InventoryPage;

  test.beforeEach(async ({ page }) => {
    inventory = new InventoryPage(page);
    // No form: the session comes from SAUCE_STANDARD_FILE
    await page.goto('/inventory.html');
    await inventory.firstItem.waitFor();
  });

  test('the inventory opens directly with the saved session', async () => {
    await expect(inventory.product('Sauce Labs Backpack')).toBeVisible();
    await expect(inventory.cartLink).toBeVisible();
  });

  test('a product added to the cart changes its button', async () => {
    await inventory.addToCart('Sauce Labs Backpack');

    await expect(inventory.removeButton('Sauce Labs Backpack')).toBeVisible();
    await expect(inventory.cartBadge).toHaveText('1');
  });

  test('two products in the cart show the badge 2', async () => {
    await inventory.addToCart('Sauce Labs Backpack');
    await inventory.addToCart('Sauce Labs Bike Light');

    await expect(inventory.cartBadge).toHaveText('2');
  });

  test('sorting by price low to high starts with 7.99', async () => {
    await inventory.sortBy('Price (low to high)');

    await expect(inventory.firstItem).toContainText('$7.99');
  });
});
