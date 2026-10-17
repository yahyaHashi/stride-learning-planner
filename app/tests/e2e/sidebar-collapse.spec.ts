import { test, expect } from '@playwright/test';

const fixture = {
  profile: { display_name: '', timezone: 'Africa/Mogadishu', onboarding_step: 4, interests: [], learning_goal: null, daily_goal_minutes: 30 },
  courses: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', title: 'Introduction to Python', platform: 'Coursera', url: 'https://www.coursera.org/learn/python', total_units: null }],
  sessions: [], rests: [],
};

test('desktop sidebar collapses, keeps links available, and remembers its state', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Desktop sidebar behavior');
  await page.addInitScript(data => localStorage.setItem('stride-preview-v1', JSON.stringify(data)), fixture);
  await page.setViewportSize({ width: 1536, height: 1024 });
  await page.goto('/preview/dashboard');
  await expect(page.getByRole('heading', { name: 'Welcome to Stride.' })).toBeVisible();

  const sidebar = page.locator('.dashboard-sidebar');
  const main = page.locator('.dashboard-main');
  const expandedWidth = await sidebar.evaluate(el => el.getBoundingClientRect().width);
  await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
  await page.screenshot({ path: '/tmp/stride-sidebar-expanded.png' });

  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(page.locator('.dashboard-shell')).toHaveClass(/sidebar-collapsed/);
  await expect(sidebar).toHaveCSS('transition-duration', '0.22s, 0.22s');
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  await expect(sidebar).toHaveCSS('width', '78px');
  const collapsedWidth = await sidebar.evaluate(el => el.getBoundingClientRect().width);
  expect(collapsedWidth).toBeLessThan(expandedWidth / 2);
  await expect.poll(() => main.evaluate(el => Math.round(el.getBoundingClientRect().left))).toBe(Math.round(collapsedWidth));
  await expect(sidebar.getByRole('link', { name: 'Settings' })).toBeVisible();
  await expect(sidebar.getByRole('link', { name: 'Your account' })).toBeVisible();
  await expect(sidebar.locator('.nav-label').first()).toBeHidden();
  await page.screenshot({ path: '/tmp/stride-sidebar-collapsed.png' });

  await sidebar.getByRole('link', { name: 'My Courses' }).click();
  await expect(page).toHaveURL(/\/preview\/courses$/);
  await expect(page.locator('.dashboard-shell')).toHaveClass(/sidebar-collapsed/);
  await page.reload();
  await expect(page.locator('.dashboard-shell')).toHaveClass(/sidebar-collapsed/);
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await expect(page.locator('.dashboard-shell')).not.toHaveClass(/sidebar-collapsed/);
  await expect.poll(() => sidebar.evaluate(el => Math.round(el.getBoundingClientRect().width))).toBe(Math.round(expandedWidth));
});

test('collapsed desktop dashboard stays within a smaller desktop viewport', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Desktop sidebar behavior');
  await page.addInitScript(data => {
    localStorage.setItem('stride-preview-v1', JSON.stringify(data));
    if (localStorage.getItem('stride-sidebar-collapsed') === null) localStorage.setItem('stride-sidebar-collapsed', 'true');
  }, fixture);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/preview/dashboard');
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1024);
  await page.screenshot({ path: '/tmp/stride-sidebar-collapsed-1024.png' });
});

test('desktop sidebar can be dragged and its width is restored', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Desktop sidebar behavior');
  await page.addInitScript(data => localStorage.setItem('stride-preview-v1', JSON.stringify(data)), fixture);
  await page.setViewportSize({ width: 1536, height: 1024 });
  await page.goto('/preview/dashboard');
  const sidebar = page.locator('.dashboard-sidebar');
  const handle = page.getByRole('separator', { name: 'Resize sidebar' });
  const box = await handle.boundingBox();
  expect(box).toBeTruthy();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await expect(sidebar).toHaveCSS('transition-duration', '0s');
  await page.mouse.move(320, box!.y + box!.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => sidebar.evaluate(el => Math.round(el.getBoundingClientRect().width))).toBe(320);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('stride-sidebar-width'))).toBe('320');
  await page.screenshot({ path: '/tmp/stride-sidebar-resized.png' });

  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(sidebar).toHaveCSS('width', '78px');
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await expect(sidebar).toHaveCSS('width', '320px');
  await page.reload();
  await expect(sidebar).toHaveCSS('width', '320px');
  await handle.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(sidebar).toHaveCSS('width', '304px');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1536);
  const resizedHandle = await handle.boundingBox();
  expect(resizedHandle).toBeTruthy();
  const y = resizedHandle!.y + resizedHandle!.height / 2;
  await page.mouse.move(resizedHandle!.x + resizedHandle!.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(78, y, { steps: 10 });
  await page.mouse.up();
  await expect(sidebar).toHaveCSS('width', '78px');
  await page.reload();
  await expect(sidebar).toHaveCSS('width', '78px');
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await expect(sidebar).toHaveCSS('width', '304px');
});

test('saved sidebar width is capped on a narrower desktop', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Desktop sidebar behavior');
  await page.addInitScript(data => {
    localStorage.setItem('stride-preview-v1', JSON.stringify(data));
    localStorage.setItem('stride-sidebar-width', '350');
  }, fixture);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/preview/dashboard');
  await expect.poll(() => page.locator('.dashboard-sidebar').evaluate(el => Math.round(el.getBoundingClientRect().width))).toBeLessThanOrEqual(225);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1024);
});

test('dragging the compact rail expands and resizes the sidebar', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Desktop sidebar behavior');
  await page.addInitScript(data => {
    localStorage.setItem('stride-preview-v1', JSON.stringify(data));
    if (localStorage.getItem('stride-sidebar-collapsed') === null) localStorage.setItem('stride-sidebar-collapsed', 'true');
  }, fixture);
  await page.setViewportSize({ width: 1536, height: 1024 });
  await page.goto('/preview/dashboard');
  const sidebar = page.locator('.dashboard-sidebar');
  const handle = page.getByRole('separator', { name: 'Expand and resize sidebar' });
  const box = await handle.boundingBox();
  expect(box).toBeTruthy();
  const y = box!.y + box!.height / 2;
  await page.mouse.move(box!.x + box!.width / 2, y);
  await page.mouse.down();
  await page.mouse.up();
  await expect(sidebar).toHaveCSS('width', '78px');
  await page.mouse.down();
  await page.mouse.move(310, y, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
  await expect(sidebar).toHaveCSS('width', '310px');
  await page.reload();
  await expect(sidebar).toHaveCSS('width', '310px');
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await page.getByRole('separator', { name: 'Expand and resize sidebar' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
});

test('dashboard fits desktop widths when the saved sidebar is wider than allowed', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Desktop sidebar behavior');
  await page.addInitScript(data => {
    localStorage.setItem('stride-preview-v1', JSON.stringify(data));
    localStorage.setItem('stride-sidebar-width', '500');
  }, fixture);
  for (const [width, height] of [[1536, 1024], [1280, 800], [1024, 768], [901, 768]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/preview/dashboard');
    await expect(page.getByRole('heading', { name: 'Welcome to Stride.' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const rail = await page.locator('.dashboard-sidebar').evaluate(el => el.getBoundingClientRect().width);
    expect(rail).toBeLessThanOrEqual(Math.max(180, Math.min(350, width * .22)) + 1);
    const clippedLabels = await page.locator('.dashboard-sidebar .nav-label').evaluateAll(labels => labels.filter(label => label.getBoundingClientRect().right > label.closest('.dashboard-sidebar')!.getBoundingClientRect().right - 8).map(label => label.textContent));
    expect(clippedLabels, `${width}px sidebar labels`).toEqual([]);
    if (width === 1536 || width === 1024) await page.screenshot({ path: `/tmp/stride-sidebar-max-${width}.png` });
  }
});

test('sidebar labels remain inside the narrowest expanded rail', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Desktop sidebar behavior');
  await page.addInitScript(data => {
    localStorage.setItem('stride-preview-v1', JSON.stringify(data));
    localStorage.setItem('stride-sidebar-width', '180');
  }, fixture);
  for (const [width, height] of [[1536, 1024], [1024, 768], [901, 768]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/preview/dashboard');
    const clippedLabels = await page.locator('.dashboard-sidebar .nav-label').evaluateAll(labels => labels.filter(label => label.getBoundingClientRect().right > label.closest('.dashboard-sidebar')!.getBoundingClientRect().right - 8).map(label => label.textContent));
    expect(clippedLabels, `${width}px narrow rail labels`).toEqual([]);
  }
});

test('sidebar geometry stays fixed across dashboard sections', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Desktop sidebar behavior');
  await page.addInitScript(data => localStorage.setItem('stride-preview-v1', JSON.stringify(data)), fixture);
  for (const [width, height] of [[1536, 1024], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    let baseline: unknown;
    for (const [route, activeName] of [['dashboard', 'Dashboard'], ['courses', 'My Courses'], ['planner', 'Planner'], ['community', 'Community'], ['rankings', 'Rankings'], ['settings', 'Settings'], ['account', 'Your account']]) {
      await page.goto(`/preview/${route}`);
      const sidebar = page.locator('.dashboard-sidebar');
      await expect(sidebar.getByRole('link', { name: activeName })).toHaveAttribute('aria-current', 'page');
      await page.evaluate(async () => { await document.fonts.ready; });
      const layout = await sidebar.evaluate(aside => {
        const box = (selector: string) => {
          const rect = aside.querySelector(selector)!.getBoundingClientRect();
          return [rect.x, rect.y, rect.width, rect.height].map(value => Math.round(value * 10) / 10);
        };
        return {
          rail: (() => { const rect = aside.getBoundingClientRect(); return [rect.x, rect.y, rect.width, rect.height].map(value => Math.round(value * 10) / 10); })(),
          logo: box('.stride-logo'),
          navigation: [...aside.querySelectorAll('nav .nav-item')].map(item => {
            const rect = item.getBoundingClientRect();
            return [rect.x, rect.y, rect.width, rect.height].map(value => Math.round(value * 10) / 10);
          }),
          footer: [...aside.querySelectorAll('.sidebar-bottom .nav-item')].map(item => {
            const rect = item.getBoundingClientRect();
            return [rect.x, rect.y, rect.width, rect.height].map(value => Math.round(value * 10) / 10);
          }),
          font: getComputedStyle(aside.querySelector('nav .nav-item')!).fontFamily,
        };
      });
      if (!baseline) baseline = layout;
      else expect(layout, `${route} sidebar at ${width}px`).toEqual(baseline);
      const clipped = await sidebar.evaluate(aside => {
        const edge = aside.getBoundingClientRect().right - 6;
        return [...aside.querySelectorAll('.nav-label, .nav-item.active')]
          .filter(item => item.getBoundingClientRect().right > edge)
          .map(item => item.textContent?.trim());
      });
      expect(clipped, `${route} clipped sidebar content at ${width}px`).toEqual([]);
      if (route === 'dashboard') {
        const accountLabel = await sidebar.locator('.account-button .nav-label').evaluate(label => ({ visible: label.clientWidth, needed: label.scrollWidth }));
        expect(accountLabel.visible, `Account label truncated at ${width}px`).toBeGreaterThanOrEqual(accountLabel.needed);
      }
      if (route === 'dashboard' || route === 'courses') await page.screenshot({ path: `/tmp/stride-sidebar-${route}-${width}.png` });
    }
  }
});
