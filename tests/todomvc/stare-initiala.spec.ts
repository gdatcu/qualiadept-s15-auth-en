import { test, expect } from '@playwright/test';
import { TodoPage } from '../pages/todomvc/TodoPage';

// The initial data comes from the file, not from clicks
test.use({ storageState: 'tests/data/todomvc-stare.json' });

test.describe('TodoMVC – initial state from storageState', () => {
  let todo: TodoPage;
  const milk = 'Buy milk';
  const bank = 'Call the bank';

  test.beforeEach(async ({ page }) => {
    todo = new TodoPage(page);
    await todo.goto();
  });

  test('the list starts with the two todos from the file', async () => {
    await expect(todo.items).toHaveCount(2);
    await expect(todo.todoItem(milk)).toBeVisible();
    await expect(todo.todoItem(bank)).toBeVisible();
  });

  test('the todo marked completed in the file appears checked', async () => {
    await expect(todo.todoItem(milk)).toHaveClass(/completed/);
    await expect(todo.todoItem(bank)).not.toHaveClass(/completed/);
  });

  test('the Active filter shows only the open todo', async () => {
    await todo.filterBy('Active');

    await expect(todo.items).toHaveCount(1);
    await expect(todo.todoItem(bank)).toBeVisible();
    await expect(todo.counter).toContainText('1');
  });

  test('a new todo is added after the ones from the file', async () => {
    await todo.addTodo('Pay the bills');

    await expect(todo.items).toHaveCount(3);
    await expect(todo.todoItem('Pay the bills')).toBeVisible();
  });

  test('Clear completed leaves only the open todo', async () => {
    await todo.clearCompleted();

    await expect(todo.todoItem(milk)).toHaveCount(0);
    await expect(todo.items).toHaveCount(1);
  });
});
