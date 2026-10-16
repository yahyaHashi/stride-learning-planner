import { test, expect } from '@playwright/test';

test('foundation renders, validates forms and serves design assets', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/');
  await expect(page).toHaveTitle('Stride');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Start your learning journey.');
  await page.goto('/dev/foundation');
  await expect(page).toHaveURL('/dev/foundation');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Check form' }).click();
  await expect(page.locator('form').getByRole('alert')).toHaveText('Enter a display name.');
  await page.getByLabel('Display name').fill('Yahye');
  await page.getByRole('button', { name: 'Check form' }).click();
  await expect(page.getByRole('status')).toHaveText('Validation passed for Yahye. No data was saved.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await page.getByRole('img', { name: 'Stride' }).evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  const assets = await request.get('/assets/screens.json');
  expect(assets.ok()).toBe(true);
  expect(await assets.json()).toHaveLength(51);
  expect(errors).toEqual([]);
  await page.screenshot({ path: `/tmp/stride-foundation-${test.info().project.name}.png`, fullPage: true });
});

test('unconfigured backend fails explicitly and rejects foreign mutations', async ({ request }) => {
  const health = await request.get('/api/health');
  expect(await health.json()).toEqual({ status: 'ok' });
  const forbidden = await request.patch('/api/profile', { headers: { origin: 'https://example.org' }, data: { display_name: 'Spoofed' } });
  expect(forbidden.status()).toBe(403);
  // Missing credentials => 503; configured project without a session => 401.
  expect([401, 503]).toContain((await request.get('/api/profile')).status());
});
