import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('stride-preview-v1', JSON.stringify({ profile: { display_name: 'Yahye Abdi Hashi', timezone: 'Africa/Mogadishu', onboarding_step: 4, interests: [], learning_goal: null, daily_goal_minutes: 30 }, courses: [], sessions: [], rests: [] })));
});

test('header profile opens on hover, keeps a usable pointer path, and navigates', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Touch opening is covered by mobile-workspace; phones do not hover.');
  await page.goto('/preview/dashboard');
  const trigger = page.getByRole('button', { name: 'Account menu' });
  await trigger.hover();
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  await page.getByRole('menuitem', { name: 'Your profile', exact: true }).hover();
  await page.waitForTimeout(300);
  await expect(menu).toBeVisible();
  await page.getByRole('menuitem', { name: 'Your profile', exact: true }).click();
  await expect(page).toHaveURL('/preview/account');
  await page.getByRole('button', { name: 'Account menu' }).hover();
  await page.getByRole('menuitem', { name: 'Settings', exact: true }).click();
  await expect(page).toHaveURL('/preview/settings');
});

test('profile menu supports keyboard, escape, outside dismissal and preview logout', async ({ page }) => {
  await page.goto('/preview/dashboard');
  const trigger = page.getByRole('button', { name: 'Account menu' });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.locator('.dashboard-header').click({ position: { x: 24, y: 4 } });
  await expect(page.getByRole('menu')).toHaveCount(0);
  await trigger.click();
  await page.getByRole('menuitem', { name: 'Log out', exact: true }).click();
  await expect(page).toHaveURL('/preview/log-in');
});
