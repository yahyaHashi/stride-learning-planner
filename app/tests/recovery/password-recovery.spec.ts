import { test, expect, type Page } from '@playwright/test';

const origin = 'http://127.0.0.1:3000';

test('mismatch feedback stays separate from fields and actions at responsive widths', async ({ page }, info) => {
  const widths = info.project.name === 'desktop' ? [1536, 1280, 768, 320] : [390];
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  for (const width of widths) {
    await page.setViewportSize({ width, height: width > 1000 ? 900 : 844 });
    await page.goto('/preview/reset-password');
    await page.getByLabel('New password', { exact: true }).fill('preview-first-password');
    await page.getByLabel('Confirm new password', { exact: true }).fill('preview-other-password');
    await page.getByRole('button', { name: 'Reset password', exact: true }).click();
    const message = page.locator('form').getByRole('alert');
    await expect(message).toHaveText('Passwords don’t match. Check both fields and try again.');
    await expect(page.getByRole('link', { name: 'Request a new reset link' })).toHaveCount(0);
    await expect(page.getByLabel('Confirm new password', { exact: true })).toBeFocused();
    await expect(page.getByLabel('Confirm new password', { exact: true })).toHaveAttribute('aria-invalid', 'true');
    const field = (await page.getByLabel('Confirm new password', { exact: true }).boundingBox())!;
    const feedback = (await message.boundingBox())!;
    const submit = (await page.getByRole('button', { name: 'Reset password', exact: true }).boundingBox())!;
    expect(feedback.y, `${width}px field/error gap`).toBeGreaterThanOrEqual(field.y + field.height + 6);
    expect(submit.y, `${width}px error/button gap`).toBeGreaterThanOrEqual(feedback.y + feedback.height + 12);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if ([1536, 390].includes(width)) await page.screenshot({ path: `/tmp/stride-password-mismatch-${width}.png`, fullPage: true });
    await page.getByLabel('Confirm new password', { exact: true }).fill('preview-first-password');
    await expect(message).toHaveCount(0);
    await expect(page.getByLabel('Confirm new password', { exact: true })).not.toHaveAttribute('aria-invalid', 'true');
  }
  expect(errors).toEqual([]);
});

async function requestLink(page: Page, email: string) {
  await page.goto('/forgot-password');
  await page.getByLabel('Email address').fill(email);
  await page.getByRole('button', { name: 'Send reset link', exact: true }).click();
  await expect(page).toHaveURL('/check-email');
  const message = await page.request.get(`http://127.0.0.1:54329/__mail?email=${encodeURIComponent(email)}`);
  return (await message.json()).callback as string | undefined;
}

test('request is private, neutral for unknown accounts and resend is throttled', async ({ page }, info) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  const email = `known-${info.project.name}@example.test`;
  const callback = await requestLink(page, email);
  expect(callback).toContain(`${origin}/auth/callback?method=recovery&code=`);
  await expect(page.getByRole('button', { name: /Resend in/ })).toBeDisabled();
  await expect(page.getByText(/If an account exists/)).toBeVisible();
  const cookie = (await page.context().cookies()).find(cookie => cookie.name === 'stride-recovery-request');
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe('Lax');
  expect(cookie?.path).toBe('/api/auth');
  for (const action of ['resend-recovery', 'forgot-password']) {
    const response = await page.request.post(`/api/auth/${action}`, { headers: { origin }, data: action === 'forgot-password' ? { email } : {} });
    expect(response.status()).toBe(429);
    expect(response.headers()['cache-control']).toContain('no-store');
  }
  expect(await requestLink(page, `unknown-${info.project.name}@example.test`)).toBeUndefined();
  await expect(page.getByText(/If an account exists/)).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain(email);
  expect(errors).toEqual([]);
});

test('real handlers exchange recovery, validate password, sign out and reject reuse', async ({ page }, info) => {
  const errors: string[] = [], warnings: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'warning') warnings.push(message.text()); });
  const email = `reset-${info.project.name}@example.test`;
  const callback = (await requestLink(page, email))!;
  await page.goto(callback);
  await expect(page).toHaveURL('/reset-password');
  await expect(page).toHaveTitle('Stride');
  await expect(page.getByRole('heading', { name: 'Set a new password' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `/tmp/stride-recovery-${info.project.name}.png` });
  await page.getByLabel('New password', { exact: true }).fill('new-fixture-password');
  await page.getByLabel('Confirm new password', { exact: true }).fill('wrong-confirmation');
  await page.getByRole('button', { name: 'Reset password', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText('match');
  await page.getByLabel('New password', { exact: true }).fill('old-fixture-password');
  await page.getByLabel('Confirm new password', { exact: true }).fill('old-fixture-password');
  await page.getByRole('button', { name: 'Reset password', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText('different password');
  await page.getByLabel('New password', { exact: true }).fill('new-fixture-password');
  await page.getByLabel('Confirm new password', { exact: true }).fill('new-fixture-password');
  await page.getByRole('button', { name: 'Reset password', exact: true }).click();
  await expect(page).toHaveURL('/password-updated');
  await expect(page.getByRole('heading', { name: 'Password updated.' })).toBeVisible();
  expect((await page.context().cookies()).filter(cookie => cookie.name.includes('auth-token') || cookie.name === 'stride-recovery-request')).toHaveLength(0);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toMatch(/fixture-password/);
  const oldLogin = await page.request.post('/api/auth/log-in', { headers: { origin }, data: { email, password: 'old-fixture-password' } });
  expect(oldLogin.status()).toBe(401);
  const newLogin = await page.request.post('/api/auth/log-in', { headers: { origin }, data: { email, password: 'new-fixture-password' } });
  expect(newLogin.status()).toBe(200);
  expect((await newLogin.json()).next).toBe('/dashboard');
  // A normal password login must not authorize the recovery-only mutation.
  const unauthorized = await page.request.post('/api/auth/reset-password', { headers: { origin }, data: { password: 'third-fixture-password', confirmation: 'third-fixture-password' } });
  expect(unauthorized.status()).toBe(401);
  await page.goto(callback);
  await expect(page).toHaveURL('/reset-password?invalid=1');
  await expect(page.getByRole('link', { name: 'Request a new reset link' })).toBeVisible();
  await expect(page.getByLabel('New password', { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]); expect(warnings).toEqual([]);
});

test('OAuth callbacks cannot masquerade as recovery and stale recovery expires', async ({ page }, info) => {
  for (const prefix of ['oauth', 'stale']) {
    const callback = (await requestLink(page, `${prefix}-${info.project.name}@example.test`))!;
    await page.goto(callback);
    await expect(page).toHaveURL('/reset-password?invalid=1');
    await expect(page.getByLabel('New password', { exact: true })).toHaveCount(0);
    const response = await page.request.post('/api/auth/reset-password', { headers: { origin }, data: { password: 'new-fixture-password', confirmation: 'new-fixture-password' } });
    expect(response.status()).toBe(401);
  }
});

test('invalid links, rate limits and foreign requests have safe recoverable errors', async ({ page }) => {
  await page.goto('/reset-password');
  await expect(page.getByRole('link', { name: 'Request a new reset link' })).toBeVisible();
  await page.goto('/auth/callback?method=recovery&error=access_denied&error_description=untrusted-provider-text');
  await expect(page).toHaveURL('/reset-password?invalid=1');
  await expect(page.getByText('untrusted-provider-text')).toHaveCount(0);
  await page.getByRole('link', { name: 'Request a new reset link' }).click();
  await page.getByLabel('Email address').fill('limited-user@example.test');
  await page.getByRole('button', { name: 'Send reset link', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText('Please wait');
  await expect(page.getByRole('button', { name: 'Send reset link', exact: true })).toBeEnabled();
  const foreign = await page.request.post('/api/auth/forgot-password', { headers: { origin: 'https://example.org' }, data: { email: 'known@example.test' } });
  expect(foreign.status()).toBe(403);
  const anonymous = await page.request.post('/api/auth/reset-password', { headers: { origin }, data: { password: 'new-fixture-password', confirmation: 'new-fixture-password' } });
  expect(anonymous.status()).toBe(401);
});
