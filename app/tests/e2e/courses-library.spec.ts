import { test, expect } from '@playwright/test';

const fixture = { profile: { display_name: '', timezone: 'Africa/Mogadishu', onboarding_step: 4, interests: [], learning_goal: null, daily_goal_minutes: 30 }, courses: [], sessions: [], rests: [] };

test('empty courses has one add action and saved courses keep the header action', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Desktop course design.');
  await page.addInitScript(data => {
    if (!localStorage.getItem('stride-preview-v1')) localStorage.setItem('stride-preview-v1', JSON.stringify(data));
  }, fixture);
  await page.goto('/preview/courses');
  await expect(page.getByRole('button', { name: 'Add a course', exact: true })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Add your first course.' })).toBeVisible();
  await expect(page.locator('.courses-heading .primary-button')).toHaveCount(0);
  await expect(page.getByLabel('Platform filter').locator('option')).toHaveCount(12);
  await page.getByRole('button', { name: 'Add a course', exact: true }).click();
  await page.getByLabel('Course name', { exact: true }).fill('Introduction to Python');
  await page.getByLabel('Learning platform', { exact: true }).selectOption('edX');
  await page.screenshot({ path: '/tmp/stride-course-form.png' });
  await page.getByRole('button', { name: 'Add course', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Introduction to Python' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add a course', exact: true })).toHaveCount(1);
  await expect(page.locator('.courses-heading .primary-button')).toBeVisible();
  await page.getByLabel('Platform filter').selectOption('Coursera');
  await expect(page.getByRole('heading', { name: 'No courses match these filters.' })).toBeVisible();
  await page.getByLabel('Platform filter').selectOption('edX');
  await expect(page.getByRole('heading', { name: 'Introduction to Python' })).toBeVisible();
  await page.getByRole('button', { name: 'Add a course', exact: true }).click();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Options for Introduction to Python' }).click();
  await page.getByRole('button', { name: 'Edit course', exact: true }).click();
  await expect(page.getByLabel('Learning platform', { exact: true })).toHaveValue('edX');
  await page.getByLabel('Learning platform', { exact: true }).selectOption('__other__');
  await page.getByLabel('Platform name', { exact: true }).fill('Open University');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await page.reload();
  await page.getByLabel('Platform filter').selectOption('Open University');
  await expect(page.getByRole('heading', { name: 'Introduction to Python' })).toBeVisible();
  await page.getByRole('button', { name: 'Options for Introduction to Python' }).click();
  await page.getByRole('button', { name: 'Edit course', exact: true }).click();
  await expect(page.getByLabel('Learning platform', { exact: true })).toHaveValue('__other__');
  await expect(page.getByLabel('Platform name', { exact: true })).toHaveValue('Open University');
});
