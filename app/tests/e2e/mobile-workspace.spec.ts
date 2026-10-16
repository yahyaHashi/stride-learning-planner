import { test, expect } from '@playwright/test';

const courseId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const sessionId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const fixture = {
  profile: { display_name: 'Yahye Abdi Hashi', timezone: 'Africa/Mogadishu', onboarding_step: 4, interests: [], learning_goal: null, daily_goal_minutes: 30 },
  courses: [{ id: courseId, title: 'Start the UX Design Process: Empathize, Define, and Ideate', platform: 'Coursera', url: 'https://coursera.org/learn/ux', total_units: 4 }],
  sessions: [{ id: sessionId, course_id: courseId, topic: 'Practise interviewing learners', scheduled_at: '2026-10-15T17:00:00Z', planned_minutes: 60, completed_at: null, completed_date: null, actual_minutes: 0, completed_units: 0 }],
  rests: [],
};

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'Touch navigation and phone agenda checks');
  await page.clock.setFixedTime(new Date('2026-10-14T05:00:00Z'));
  await page.addInitScript(data => {
    if (!localStorage.getItem('stride-preview-v1')) localStorage.setItem('stride-preview-v1', JSON.stringify(data));
  }, fixture);
});

test('all main destinations remain reachable from the fixed navigation and account menu by touch', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/preview/dashboard');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(nav.getByRole('link')).toHaveCount(5);
  const boxes = await nav.getByRole('link').evaluateAll(links => links.map(link => {
    const box = link.getBoundingClientRect();
    return { top: box.top, width: box.width, height: box.height, bottom: box.bottom };
  }));
  expect(new Set(boxes.map(box => box.top)).size).toBe(1);
  for (const box of boxes) {
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.bottom).toBeLessThanOrEqual(page.viewportSize()!.height);
  }
  for (const [name, route] of [['Planner','planner'],['Community','community'],['Rankings','rankings'],['My Courses','courses'],['Dashboard','dashboard']]) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await nav.getByRole('link', { name, exact: true }).tap();
    await expect(page).toHaveURL(`/preview/${route}`);
    await expect(page.locator('main h1').first()).toBeVisible();
  }
  await page.getByRole('button', { name: 'Account menu' }).tap();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.getByRole('menuitem', { name: 'Settings', exact: true }).tap();
  await expect(page).toHaveURL('/preview/settings');
  expect(errors).toEqual([]);
});

test('phone agenda opens the saved session and schedules another day without hiding its action', async ({ page }) => {
  await page.goto('/preview/planner');
  await page.locator('.planner-event').tap();
  await expect(page).toHaveURL(`/preview/planner/${sessionId}`);
  await expect(page.getByRole('heading', { name: fixture.courses[0].title })).toBeVisible();
  await page.getByRole('link', { name: 'Back to Planner', exact: true }).tap();
  await page.getByRole('link', { name: 'Plan a session on 2026-10-16', exact: true }).tap();
  await expect(page.getByLabel('Date', { exact: true })).toHaveValue('2026-10-16');
  await page.getByLabel('Start time', { exact: true }).fill('20:00');
  await page.getByLabel('Session focus (optional)').fill('Practise the next UX lesson');
  const save = page.getByRole('button', { name: 'Schedule session', exact: true });
  await save.scrollIntoViewIfNeeded();
  const box = await save.boundingBox();
  const navBox = await page.getByRole('navigation', { name: 'Main navigation' }).boundingBox();
  expect(box!.y + box!.height).toBeLessThanOrEqual(navBox!.y);
  await save.tap();
  await expect(page.getByText('Session scheduled', { exact: true })).toBeVisible();
  await expect(page.locator('.planner-event')).toHaveCount(2);
  await page.reload();
  await expect(page.locator('.planner-event')).toHaveCount(2);
});

test('study group setup and session planning remain usable on a phone', async ({ page }) => {
  await page.goto('/preview/community/new');
  await page.getByLabel('Group name', { exact: true }).fill('UX learning partners');
  await page.getByLabel('Field', { exact: true }).selectOption('Computer Science');
  await page.getByLabel('Use a saved course (optional)', { exact: true }).selectOption(courseId);
  await page.getByRole('button', { name: 'Create study group', exact: true }).tap();
  await page.getByRole('link', { name: 'I’ll invite friends later', exact: true }).tap();
  await expect(page.locator('main h1')).toHaveText('UX learning partners');
  await page.getByRole('tab', { name: 'Study plan', exact: true }).tap();
  await page.getByRole('link', { name: 'Plan a group session', exact: true }).tap();
  await page.getByLabel('Session title', { exact: true }).fill('Practice together');
  await page.getByLabel('Learning focus', { exact: true }).fill('Review research questions together');
  await page.getByLabel('Date', { exact: true }).fill('2026-10-16');
  await page.getByRole('button', { name: 'Schedule session', exact: true }).tap();
  await expect(page.locator('main h1')).toHaveText('Practice together');
  await expect(page.locator('.group-attendees-detail')).toContainText('1 attending');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
