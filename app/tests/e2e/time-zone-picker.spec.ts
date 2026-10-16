import { expect, test } from '@playwright/test';

const fixture = {
  profile: { display_name: '', timezone: 'Africa/Mogadishu', onboarding_step: 4, interests: [], learning_goal: null, daily_goal_minutes: 30 },
  courses: [], sessions: [], rests: [],
};

test('time zone search covers diaspora locations and saves an IANA zone', async ({ page }, testInfo) => {
  await page.addInitScript(data => {
    if (!localStorage.getItem('stride-preview-v1')) localStorage.setItem('stride-preview-v1', JSON.stringify(data));
  }, fixture);
  await page.goto('/preview/settings');

  const trigger = page.getByRole('button', { name: /Time zone.*Mogadishu.*Somalia/ });
  await trigger.click();
  await expect(page.getByText('Choose your time zone')).toBeVisible();
  await expect(page.getByRole('button', { name: /Mogadishu, Somalia, UTC\+3/ })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search time zones' }).fill('Dubai');
  await expect(page.getByRole('button', { name: /Dubai, United Arab Emirates, UTC\+4/ })).toBeVisible();
  await page.getByRole('button', { name: /Dubai, United Arab Emirates, UTC\+4/ }).click();
  await expect(page.getByRole('button', { name: /Time zone.*Dubai.*United Arab Emirates/ })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Search time zones' })).toBeHidden();
  await page.getByRole('button', { name: 'Save changes' }).evaluate(element => element.scrollIntoView({ block: 'center' }));
  if (testInfo.project.name === 'mobile') {
    const box = await page.getByRole('button', { name: 'Save changes' }).boundingBox();
    if (!box) throw new Error('Save changes is not visible');
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  } else await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.locator('.settings-saved')).toContainText('Learning preferences saved');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('stride-preview-v1')!).profile.timezone)).toBe('Asia/Dubai');
  await page.reload();
  await expect(page.getByRole('button', { name: /Time zone.*Dubai.*United Arab Emirates/ })).toBeVisible();

  await page.getByRole('button', { name: /Time zone.*Dubai.*United Arab Emirates/ }).click();
  await page.getByRole('searchbox', { name: 'Search time zones' }).fill('Anchorage');
  await expect(page.getByRole('button', { name: /Anchorage.*America.*UTC/ })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search time zones' }).fill('London');
  await expect(page.getByRole('button', { name: /London, United Kingdom, UTC/ })).toBeVisible();
  await page.waitForTimeout(250);
  await page.screenshot({ path: `/tmp/stride-time-zone-picker-${testInfo.project.name}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
