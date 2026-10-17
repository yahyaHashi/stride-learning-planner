import { test, expect } from '@playwright/test';

test('Google is available on both auth screens without email validation or preview accounts', async ({ page }) => {
  for (const mode of ['sign-up', 'log-in']) {
    await page.goto(`/preview/${mode}`);
    await page.getByRole('button', { name: 'Continue with Google' }).click();
    await expect(page.locator('form').getByRole('alert')).toContainText('connected accounts');
    await expect(page).toHaveURL(`/preview/${mode}`);
    expect(await page.evaluate(() => localStorage.getItem('stride-preview-v1'))).toBeNull();
  }
});

test('unconfigured Google auth stays on the form and foreign requests are rejected', async ({ page, request }) => {
  await page.route('**/api/auth/google', route => route.fulfill({ status: 303, headers: { location: '/log-in?authError=google-failed' } }));
  for (const mode of ['sign-up', 'log-in']) {
    await page.goto(`/${mode}`);
    await page.getByRole('button', { name: 'Continue with Google' }).click();
    await expect(page.locator('form').getByRole('alert')).toContainText('Google sign-in could not be completed');
    await expect(page).toHaveURL('/log-in?authError=google-failed');
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
  }
  const response = await request.post('/api/auth/google', { headers: { origin: 'https://example.org' }, data: {} });
  expect(response.status()).toBe(403);
});

test('OAuth handoff blocks duplicate submission and cancellation returns to a usable login', async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/auth/google', async route => {
    expect(Object.fromEntries(new URLSearchParams(route.request().postData() ?? ''))).toEqual({ next: '' });
    await pending;
    await route.fulfill({ status: 303, headers: { location: '/auth/callback?method=google&error=access_denied&error_description=untrusted-provider-text' } });
  });
  await page.goto('/log-in');
  // Exercise the hydrated loading state; a separate test covers pre-hydration clicks.
  await page.getByRole('button', { name: 'Show password', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Hide password', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Continue with Google' }).click({ noWaitAfter: true });
  try {
    await expect.poll(() => page.evaluate(() => ({
      opening: document.querySelector<HTMLButtonElement>('.google-button')?.disabled,
      emailDisabled: document.querySelector<HTMLInputElement>('#email')?.disabled,
      passwordDisabled: document.querySelector<HTMLInputElement>('#password')?.disabled,
      emailSubmitDisabled: document.querySelector<HTMLButtonElement>('.auth-form > .primary-button')?.disabled,
    }))).toEqual({ opening: true, emailDisabled: true, passwordDisabled: true, emailSubmitDisabled: true });
  } finally { release(); }
  await expect(page).toHaveURL('/log-in?authError=google-cancelled');
  await expect(page.locator('form').getByRole('alert')).toHaveText('Google sign-in was cancelled. Try again or use email.');
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Log in', exact: true })).toBeEnabled();
  await expect(page.getByText('untrusted-provider-text')).toHaveCount(0);
});

test('Google callback failures keep redirects local and hide provider error details', async ({ page, request }) => {
  const response = await request.get('/auth/callback?method=google&error=server_error&next=https://example.org&error_description=untrusted-provider-text', { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toBe('http://127.0.0.1:3000/log-in?authError=google-failed');
  expect(response.headers()['cache-control']).toContain('no-store');
  await page.goto('/log-in?authError=google-failed');
  await expect(page.locator('form').getByRole('alert')).toContainText('could not be completed');
  await expect(page.getByText('untrusted-provider-text')).toHaveCount(0);
  await page.goto('/log-in?authError=arbitrary-provider-error');
  await expect(page.locator('form').getByRole('alert')).toHaveCount(0);
});

test('auth forms still fit one screen with Google and error messages', async ({ page }, info) => {
  if (info.project.name !== 'desktop') { test.skip(); return; }
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const [width, height] of [[1536, 1024], [1280, 720], [1024, 768], [768, 1024], [390, 844], [375, 667], [320, 568]]) {
    await page.setViewportSize({ width, height });
    for (const mode of ['sign-up', 'log-in']) {
      await page.goto(`/preview/${mode}`);
      await page.evaluate(() => document.fonts.ready);
      for (const state of ['normal', 'error']) {
        if (state === 'error') await page.getByRole('button', { name: 'Continue with Google' }).click();
        const size = await page.evaluate(() => ({ pageHeight: document.documentElement.scrollHeight, pageWidth: document.documentElement.scrollWidth, viewportHeight: innerHeight, viewportWidth: innerWidth }));
        expect(size.pageHeight <= size.viewportHeight + 1 && size.pageWidth <= size.viewportWidth, `${mode}, ${state}, ${width}×${height}: ${JSON.stringify(size)}`).toBe(true);
        await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeInViewport({ ratio: 1 });
        await expect(page.locator('form > .primary-button')).toBeInViewport({ ratio: 1 });
        await expect(page.locator('.auth-alternate a')).toBeInViewport({ ratio: 1 });
      }
    }
  }
  expect(errors).toEqual([]);
});


test('first click submits only Google intent before hydration, even with saved credentials', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  let requests = 0;
  await page.route('**/api/auth/google', async route => {
    requests++;
    expect(Object.fromEntries(new URLSearchParams(route.request().postData() ?? ''))).toEqual({ next: '' });
    await route.fulfill({ status: 303, headers: { location: '/auth/callback?method=google&error=access_denied' } });
  });
  await page.goto('http://127.0.0.1:3000/log-in');
  await page.getByLabel('Email', { exact: true }).fill('saved@example.com');
  await page.getByLabel('Password', { exact: true }).fill('saved-test-password');
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await expect(page).toHaveURL(/authError=google-cancelled/);
  expect(requests).toBe(1);
  await context.close();
});

test('native Google POST sets PKCE cookies and redirects without trusting an external next URL', async ({ request }) => {
  const response = await request.post('/api/auth/google', {
    headers: { origin: 'http://127.0.0.1:3000' },
    form: { next: 'https://example.org' }, maxRedirects: 0,
  });
  expect(response.status()).toBe(303);
  const destination = new URL(response.headers().location);
  expect(destination.pathname).toBe('/auth/v1/authorize');
  expect(destination.searchParams.get('provider')).toBe('google');
  expect(destination.searchParams.get('prompt')).toBe('select_account');
  expect(destination.searchParams.get('redirect_to')).toBe('http://127.0.0.1:3000/auth/callback?method=google');
  expect(destination.searchParams.get('code_challenge')).toBeTruthy();
  expect(response.headers()['set-cookie']).toContain('code-verifier');
  const foreign = await request.post('/api/auth/google', { headers: { origin: 'https://example.org' }, form: {}, maxRedirects: 0 });
  expect(foreign.status()).toBe(403);
});
