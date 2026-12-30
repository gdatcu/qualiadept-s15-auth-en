import { test, expect } from '../fixtures/auth';

test.describe('Suite A – CRUD with the active session', () => {
  test('adds an urgent task with the active session', async ({
    tracker,
    verify,
  }) => {
    const name = `Authenticated task ${Date.now()}`;
    await tracker.addTask(name, 'high');

    await verify(name, { priority: 'Ridicată', completed: false });
    await expect(tracker.rows).toHaveCount(6);
  });

  test('two tasks added in a row both appear', async ({
    tracker,
  }) => {
    const first = `First task ${Date.now()}`;
    const second = `Second task ${Date.now()}`;

    await tracker.addTask(first);
    // Salvează is re-enabled only after the POST response
    await expect(tracker.taskRow(first)).toBeVisible();
    await tracker.addTask(second);

    await expect(tracker.taskRow(second)).toBeVisible();
    await expect(tracker.rows).toHaveCount(7);
  });

  test('creates, completes and deletes its own task', async ({
    tracker,
    verify,
  }) => {
    const name = `Full cycle ${Date.now()}`;
    await tracker.addTask(name);
    await expect(tracker.taskRow(name)).toBeVisible();

    await tracker.completeTask(name);
    await verify(name, { completed: true });

    await tracker.deleteTask(name);
    await expect(tracker.taskRow(name)).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(5);
  });
});
