import { test, expect } from '@playwright/test';
const courseId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const secondId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

test('recovery preview validates, reveals passwords and returns to login without retaining credentials', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/preview/forgot-password');
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText('valid email');
  await page.getByLabel('Email address').fill('preview@example.test');
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page).toHaveURL('/preview/check-email');
  await page.getByRole('button', { name: 'Resend link', exact: true }).click();
  await expect(page.locator('p[role=status]')).toHaveText('Preview only. No email was sent.');
  await expect(page.getByRole('button', { name: /Resend in/ })).toBeDisabled();
  await page.getByRole('link', { name: 'Preview reset form' }).click();
  await page.getByLabel('New password', { exact: true }).fill('preview-only-password');
  await page.getByLabel('Confirm new password', { exact: true }).fill('different-password');
  await page.getByRole('button', { name: 'Show new password', exact: true }).click();
  await expect(page.getByLabel('New password', { exact: true })).toHaveAttribute('type', 'text');
  await expect(page.getByLabel('Confirm new password', { exact: true })).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Reset password', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText('match');
  const action = await page.getByRole('button', { name: 'Reset password', exact: true }).boundingBox();
  expect(action!.y + action!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  await page.getByLabel('Confirm new password', { exact: true }).fill('preview-only-password');
  await page.getByRole('button', { name: 'Reset password', exact: true }).click();
  await expect(page).toHaveURL('/preview/password-updated');
  await expect(page.getByText('The preview flow is complete. No password was changed.')).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toMatch(/preview-only-password|preview@example/);
  await page.getByRole('link', { name: 'Back to log in' }).click();
  await expect(page).toHaveURL('/preview/log-in');
  expect(errors).toEqual([]);
});

test('course search, edit, selected-course actions, history, archive and restore persist', async ({ page }) => {
  test.setTimeout(120000);
  await page.clock.setFixedTime(new Date('2026-10-10T06:00:00Z'));
  await page.addInitScript(({ courseId, secondId }) => {
    if (!localStorage.getItem('stride-preview-v1')) localStorage.setItem('stride-preview-v1', JSON.stringify({
      profile: { display_name: '', timezone: 'Africa/Mogadishu', onboarding_step: 4, interests: [], learning_goal: null, daily_goal_minutes: null },
      courses: [{ id: courseId, title: 'Introduction to Python', platform: 'Coursera', url: 'https://www.coursera.org/learn/python', total_units: null }, { id: secondId, title: 'Design practice', platform: 'Other', url: null, total_units: null }],
      sessions: [], rests: [],
    }));
  }, { courseId, secondId });
  await page.goto('/preview/courses');
  await page.getByRole('button', { name: 'Add a course', exact: true }).click();
  await expect(page.getByLabel('Course link (optional)')).toHaveValue('');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByLabel('Search your courses').fill('no match');
  await expect(page.getByRole('heading', { name: 'No courses match these filters.' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('link', { name: 'View course', exact: true }).click();
  await expect(page).toHaveURL(`/preview/courses/${secondId}`);
  await page.getByRole('button', { name: 'Edit course', exact: true }).click();
  await page.getByLabel('Course name', { exact: true }).fill('Design fundamentals');
  await page.getByLabel('Total units (optional)').fill('2');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Design fundamentals' })).toBeVisible();
  await page.getByRole('button', { name: 'Plan a session', exact: true }).click();
  await expect(page.getByLabel('Course', { exact: true })).toHaveValue(secondId);
  await expect(page.getByLabel('Planned minutes')).toHaveValue('');
  await page.getByLabel('What will you study?').fill('Colour practice');
  await page.getByLabel('Date and time').fill('2026-10-10T10:00');
  await page.getByLabel('Planned minutes').fill('15');
  await page.getByRole('button', { name: 'Save session' }).click();
  await expect(page.getByRole('heading', { name: 'Colour practice' })).toBeVisible();
  await page.getByRole('button', { name: 'Log progress', exact: true }).click();
  await expect(page.getByLabel('Course', { exact: true })).toHaveValue(secondId);
  await page.getByLabel('What will you study?').fill('Manual design study');
  await page.getByLabel('Actual minutes studied').fill('20');
  await page.getByLabel('Units completed').fill('2');
  await page.getByRole('button', { name: 'Save learning' }).click();
  await expect(page.getByRole('heading', { name: 'Manual design study' })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Course progress' })).toHaveAttribute('aria-valuenow', '100');
  await page.getByRole('button', { name: 'Edit course', exact: true }).click();
  await page.getByLabel('Total units (optional)').fill('1');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText('units already logged');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('link', { name: 'Back to My Courses' }).click();
  await page.getByRole('button', { name: 'Completed (1)', exact: true }).click();
  await page.getByRole('button', { name: 'Options for Design fundamentals' }).click();
  await page.getByRole('button', { name: 'Archive course', exact: true }).click();
  await page.getByRole('button', { name: 'Archive course', exact: true }).click();
  await page.getByRole('button', { name: 'Archived (1)', exact: true }).click();
  await page.getByRole('button', { name: 'Options for Design fundamentals' }).click();
  await page.getByRole('button', { name: 'Restore course', exact: true }).click();
  await page.getByRole('button', { name: 'Restore course', exact: true }).click();
  await page.getByRole('button', { name: 'Completed (1)', exact: true }).click();
  await page.getByRole('link', { name: 'View course', exact: true }).click();
  await expect(page).toHaveURL(`/preview/courses/${secondId}`);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Manual design study' })).toBeVisible();
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('stride-preview-v1')!));
  expect(data.courses.find((c: { id: string }) => c.id === secondId).archived_at).toBeNull();
  expect(data.sessions.filter((s: { completed_at: string | null }) => s.completed_at)).toHaveLength(1);
  expect(data.sessions.every((s: { course_id: string }) => s.course_id === secondId)).toBe(true);
});

test('recovery API rejects unsafe requests and expired callbacks render a new-link action', async ({ page, request }) => {
  const malformed = await request.post('/api/auth/reset-password', { headers: { origin: 'http://127.0.0.1:3000' }, data: { password: 'preview-pass', confirmation: 'mismatch' } });
  expect(malformed.status()).toBe(400);
  const foreign = await request.post('/api/auth/forgot-password', { headers: { origin: 'https://example.org' }, data: { email: 'preview@example.test' } });
  expect(foreign.status()).toBe(403);
  const response = await request.post('/api/auth/forgot-password', { headers: { origin: 'http://127.0.0.1:3000' }, data: { email: 'preview@example.test' } });
  expect(response.status()).toBe(503);
  await page.goto('/auth/callback?method=recovery&error=access_denied&error_description=untrusted-provider-message');
  await expect(page).toHaveURL('/reset-password?invalid=1');
  await expect(page.getByRole('link', { name: 'Request a new reset link' })).toBeVisible();
  await expect(page.getByLabel('New password', { exact: true })).toHaveCount(0);
  await expect(page.getByText('untrusted-provider-message')).toHaveCount(0);
});
