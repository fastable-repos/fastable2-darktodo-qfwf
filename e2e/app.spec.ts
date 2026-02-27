import { test, expect } from '@playwright/test'
import { captureScreenshot } from './helpers'

// ── helpers ────────────────────────────────────────────────────────────────

async function addTask(page: import('@playwright/test').Page, text: string) {
  await page.getByTestId('task-input').fill(text)
  await page.getByTestId('task-input').press('Enter')
}

// ── tests ──────────────────────────────────────────────────────────────────

test.beforeEach(async ({ page }) => {
  // Clear localStorage before each test for isolation
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

// 1. Happy path — Add a task
test('add a task via Enter key', async ({ page }) => {
  const input = page.getByTestId('task-input')
  const counter = page.getByTestId('task-counter')

  // Initially 0 tasks
  await expect(counter).toHaveText('0 tasks left')

  await input.fill('Buy groceries')
  await input.press('Enter')

  // Task appears in the list
  const taskText = page.getByTestId('task-text').first()
  await expect(taskText).toHaveText('Buy groceries')

  // Input cleared
  await expect(input).toHaveValue('')

  // Checkbox is unchecked
  const checkbox = page.getByTestId('task-checkbox').first()
  await expect(checkbox).toHaveAttribute('aria-checked', 'false')

  // Counter increments
  await expect(counter).toHaveText('1 task left')

  await captureScreenshot(page, '01-add-task')
})

test('add a task via Add button', async ({ page }) => {
  await page.getByTestId('task-input').fill('Walk the dog')
  await page.getByTestId('add-button').click()

  await expect(page.getByTestId('task-text').first()).toHaveText('Walk the dog')
  await expect(page.getByTestId('task-counter')).toHaveText('1 task left')
})

// 2. Happy path — Complete a task
test('complete a task toggles strikethrough and decrements counter', async ({ page }) => {
  await addTask(page, 'Read a book')

  const counter = page.getByTestId('task-counter')
  await expect(counter).toHaveText('1 task left')

  const checkbox = page.getByTestId('task-checkbox').first()
  await checkbox.click()

  // aria-checked flips to true
  await expect(checkbox).toHaveAttribute('aria-checked', 'true')

  // Task text has strikethrough (line-through class)
  const taskText = page.getByTestId('task-text').first()
  await expect(taskText).toHaveClass(/line-through/)

  // Counter decrements
  await expect(counter).toHaveText('0 tasks left')

  await captureScreenshot(page, '02-complete-task')
})

// 3. Happy path — Delete a task
test('delete a task removes it from the list', async ({ page }) => {
  await addTask(page, 'Task to delete')

  await expect(page.getByTestId('task-item')).toHaveCount(1)

  // Hover to reveal the delete button, then click it
  const taskItem = page.getByTestId('task-item').first()
  await taskItem.hover()

  const deleteBtn = page.getByTestId('delete-button').first()
  await deleteBtn.click()

  // Task is gone
  await expect(page.getByTestId('task-item')).toHaveCount(0)

  // Empty state visible
  await expect(page.getByTestId('empty-state')).toBeVisible()

  await captureScreenshot(page, '03-delete-task')
})

// 4. Happy path — Filter tabs
test('filter tabs show correct subsets', async ({ page }) => {
  await addTask(page, 'Active task 1')
  await addTask(page, 'Active task 2')
  await addTask(page, 'Completed task')

  // Complete the third task
  await page.getByTestId('task-checkbox').nth(2).click()

  // All filter (default)
  await expect(page.getByTestId('task-item')).toHaveCount(3)

  // Active filter
  await page.getByTestId('filter-active').click()
  await expect(page.getByTestId('task-item')).toHaveCount(2)
  const activeTexts = page.getByTestId('task-text')
  await expect(activeTexts.nth(0)).toHaveText('Active task 1')
  await expect(activeTexts.nth(1)).toHaveText('Active task 2')

  // Completed filter
  await page.getByTestId('filter-completed').click()
  await expect(page.getByTestId('task-item')).toHaveCount(1)
  await expect(page.getByTestId('task-text').first()).toHaveText('Completed task')

  // All filter again
  await page.getByTestId('filter-all').click()
  await expect(page.getByTestId('task-item')).toHaveCount(3)

  await captureScreenshot(page, '04-filter-tabs')
})

// 5. Edge case — Empty input
test('empty or whitespace-only input does not add a task', async ({ page }) => {
  const input = page.getByTestId('task-input')

  // Press Enter on empty input
  await input.press('Enter')
  await expect(page.getByTestId('task-item')).toHaveCount(0)

  // Click Add on whitespace input
  await input.fill('   ')
  await page.getByTestId('add-button').click()
  await expect(page.getByTestId('task-item')).toHaveCount(0)

  // Empty state should be visible
  await expect(page.getByTestId('empty-state')).toBeVisible()
})

// 6. Edge case — Clear completed
test('clear completed removes all completed tasks and keeps active ones', async ({ page }) => {
  await addTask(page, 'Keep me')
  await addTask(page, 'Delete me 1')
  await addTask(page, 'Delete me 2')

  // Complete the last two
  await page.getByTestId('task-checkbox').nth(1).click()
  await page.getByTestId('task-checkbox').nth(2).click()

  // Counter shows 1 left (the active one)
  await expect(page.getByTestId('task-counter')).toHaveText('1 task left')

  // Click Clear completed
  await page.getByTestId('clear-completed').click()

  // Only the active task remains
  await expect(page.getByTestId('task-item')).toHaveCount(1)
  await expect(page.getByTestId('task-text').first()).toHaveText('Keep me')

  await captureScreenshot(page, '06-clear-completed')
})

// 7. Data persistence across page reload
test('tasks persist across page reload', async ({ page }) => {
  await addTask(page, 'Persistent task')
  await addTask(page, 'Another task')

  // Complete the first task
  await page.getByTestId('task-checkbox').first().click()

  // Reload the page
  await page.reload()

  // Both tasks still there
  await expect(page.getByTestId('task-item')).toHaveCount(2)

  // First task is still completed (strikethrough)
  const firstText = page.getByTestId('task-text').first()
  await expect(firstText).toHaveClass(/line-through/)

  // Second task is still active
  const secondText = page.getByTestId('task-text').nth(1)
  await expect(secondText).not.toHaveClass(/line-through/)

  // Counter reflects 1 remaining
  await expect(page.getByTestId('task-counter')).toHaveText('1 task left')

  await captureScreenshot(page, '07-persistence')
})

// 8. Edge case — Empty state messages
test('empty state is shown when no tasks exist', async ({ page }) => {
  await expect(page.getByTestId('empty-state')).toBeVisible()
  await expect(page.getByTestId('empty-state')).toContainText('No tasks yet')

  await captureScreenshot(page, '08-empty-state')
})

test('empty state shown when filter matches no tasks', async ({ page }) => {
  await addTask(page, 'Only active task')

  // Switch to Completed — no tasks there
  await page.getByTestId('filter-completed').click()
  await expect(page.getByTestId('empty-state')).toBeVisible()
  await expect(page.getByTestId('empty-state')).toContainText('No tasks match this filter')
})

// Screenshot — main screen with mixed tasks
test('screenshot — main screen with tasks', async ({ page }) => {
  await addTask(page, 'Design landing page')
  await addTask(page, 'Write unit tests')
  await addTask(page, 'Deploy to production')
  await addTask(page, 'Review pull requests')

  // Complete the first two
  await page.getByTestId('task-checkbox').nth(0).click()
  await page.getByTestId('task-checkbox').nth(1).click()

  await captureScreenshot(page, 'main-screen-with-tasks')
})
