import { test, expect } from '@playwright/test';

const fixture = { profile: { display_name:'', timezone:'Africa/Mogadishu', onboarding_step:4, interests:[], learning_goal:null, daily_goal_minutes:30 }, courses:[], sessions:[], rests:[] };

test('community discovery stays spacious and keeps filtering and creation reachable', async ({page}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Desktop discovery redesign');
  await page.addInitScript(data => localStorage.setItem('stride-preview-v1',JSON.stringify(data)), fixture);
  await page.goto('/preview/community');
  await expect(page.locator('.community-circle-card')).toHaveCount(3);
  for (const width of [1536,1280,1024]) {
    await page.setViewportSize({width,height:800});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    expect(await page.locator('.community-circle-card').first().evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(130);
    await expect(page.locator('.community-circle-card h3').first()).toHaveCSS('white-space','normal');
    await expect(page.getByRole('link',{name:'Create a study group',exact:true})).toHaveCount(1);
  }
  await page.getByRole('button',{name:'Data Science',exact:true}).click();
  await expect(page.locator('.community-circle-card')).toHaveCount(1);
  await page.getByLabel('Filter by field').selectOption('All fields');
  await page.getByLabel('Search study groups or topics').fill('business');
  await expect(page.locator('.community-circle-card')).toHaveCount(1);
  await expect(page.locator('.community-circle-card')).toContainText('Somali Business Study Group');
  await page.getByLabel('Search study groups or topics').fill('no such circle');
  await expect(page.getByRole('heading',{name:'No circles found.',exact:true})).toBeVisible();
  await page.getByLabel('Search study groups or topics').fill('');
  await page.getByRole('tab',{name:'My groups',exact:true}).click();
  await expect(page.getByRole('heading',{name:'You haven’t joined a study group yet.',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'Create a study group',exact:true})).toHaveCount(1);
  await page.getByRole('link',{name:'Create a study group',exact:true}).click();
  await expect(page).toHaveURL(/\/preview\/community\/new$/);
  await expect(page.getByLabel('Group name',{exact:true})).toBeVisible();
});
