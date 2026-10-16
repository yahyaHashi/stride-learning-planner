import { expect, test } from '@playwright/test';

const fixture = {
  profile: { display_name: '', timezone: 'Africa/Mogadishu', onboarding_step: 4, interests: [], learning_goal: null, daily_goal_minutes: 30, preferred_study_time: null },
  courses: [], sessions: [], rests: [],
};

test('preferred time can be suggested, set exactly, saved, and cleared', async ({ page }, testInfo) => {
  await page.addInitScript(data => {
    if (!localStorage.getItem('stride-preview-v1')) localStorage.setItem('stride-preview-v1', JSON.stringify(data));
  }, fixture);
  await page.goto('/preview/settings');

  const trigger = page.getByRole('button', { name: /Preferred study time.*Choose a time/ });
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(page.getByText('When do you like to study?')).toBeVisible();
  await page.getByRole('button', { name: /Morning.*7:00 AM/ }).click();
  await expect(page.getByRole('button', { name: /Preferred study time.*7:00 AM/ })).toBeVisible();

  await page.getByRole('button', { name: /Preferred study time.*7:00 AM/ }).click();
  await page.getByLabel('Hour').selectOption('6');
  await page.getByLabel('Minute').selectOption('11');
  await page.getByRole('button', { name: 'PM', exact: true }).click();
  await page.getByRole('button', { name: 'Apply time' }).click();
  await expect(page.getByRole('button', { name: /Preferred study time.*6:11 PM/ })).toBeVisible();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.locator('.settings-saved')).toContainText('Learning preferences saved');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('stride-preview-v1')!).profile.preferred_study_time)).toBe('18:11');
  await page.reload();
  await expect(page.getByRole('button', { name: /Preferred study time.*6:11 PM/ })).toBeVisible();

  await page.getByRole('button', { name: /Preferred study time.*6:11 PM/ }).click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: `/tmp/stride-preferred-time-picker-${testInfo.project.name}.png` });
  await page.getByRole('button', { name: 'Clear time' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('stride-preview-v1')!).profile.preferred_study_time)).toBeNull();
  await expect(page.getByRole('button', { name: /Preferred study time.*Choose a time/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
