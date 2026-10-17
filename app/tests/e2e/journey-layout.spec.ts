import { test, expect } from '@playwright/test';

export const courseId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const fixture = {
  profile: { display_name: '', timezone: 'Africa/Mogadishu', onboarding_step: 4, interests: [], learning_goal: null, daily_goal_minutes: 30 },
  courses: [{ id: courseId, title: 'Introduction to Python', platform: 'Coursera', url: 'https://www.coursera.org/learn/python', total_units: null }],
  sessions: [], rests: [],
};

test('dashboard, recovery and course screens fit the viewport with visible primary actions', async ({ page }, testInfo) => {
  test.setTimeout(120000);
  test.skip(testInfo.project.name !== 'desktop', 'Explicit desktop and phone matrix in one test');
  await page.addInitScript(data => localStorage.setItem('stride-preview-v1', JSON.stringify(data)), fixture);
  const routes = [
    ['07-dashboard', 'dashboard', 'Welcome to Stride.', 'Start learning'],
    ['48-forgot-password', 'forgot-password', 'Forgot your password?', 'Send reset link'],
    ['49-check-email', 'check-email', 'Check your email.', 'Back to log in'],
    ['50-reset-password', 'reset-password', 'Set a new password', 'Reset password'],
    ['51-password-updated', 'password-updated', 'Password updated.', 'Back to log in'],
    ['08-my-courses', 'courses', 'My Courses', 'View course'],
    ['09-course-details', `courses/${courseId}`, 'Introduction to Python', 'Plan a session'],
  ];
  const sizes = [[1536,1024],[1440,900],[1280,720],[1024,768]];
  if (process.env.STRIDE_CHECK_MOBILE === '1') sizes.push([768,1024],[390,844],[320,568]);
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    for (const [screen, route, heading, action] of routes) {
      await page.goto(`/preview/${route}`);
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
      await page.evaluate(async () => { await document.fonts.ready; });
      await expect.poll(() => page.locator('img:visible').evaluateAll(images => images.every(img => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0))).toBe(true);
      const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }));
      expect(dimensions.width, `${screen} ${width}x${height} horizontal overflow`).toBeLessThanOrEqual(width);
      const scrollingScreen = screen === '08-my-courses' || screen === '09-course-details';
      if (!scrollingScreen) expect(dimensions.height, `${screen} ${width}x${height} vertical overflow`).toBeLessThanOrEqual(height);
      const target = page.getByRole(screen === '48-forgot-password' || screen === '50-reset-password' || screen === '09-course-details' ? 'button' : 'link', { name: action, exact: true });
      if (scrollingScreen) await target.scrollIntoViewIfNeeded();
      const box = await target.boundingBox();
      expect(box, `${screen} primary action`).toBeTruthy();
      expect(box!.y + box!.height, `${screen} action clipped at ${width}x${height}`).toBeLessThanOrEqual(height);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      if (width === 1536 || width === 390 || width === 320) await page.screenshot({ path: `/tmp/stride-journey-${screen}-${width}.png` });
    }
  }
});
