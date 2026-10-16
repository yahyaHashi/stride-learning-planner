import { test, expect } from '@playwright/test';

const course = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const fixture = { profile:{ display_name:'Learner', timezone:'Africa/Mogadishu', onboarding_step:4, interests:[], learning_goal:null, daily_goal_minutes:30 }, courses:[{id:course,title:'UX Design',platform:'Coursera',url:'https://coursera.org/learn/ux',total_units:4}], sessions:[], rests:[] };
test.beforeEach(async ({page}) => {
  await page.addInitScript(data => localStorage.setItem('stride-preview-v1',JSON.stringify(data)),fixture);
});

test('platform settings explain actual sync availability without inventing a connection', async ({page}) => {
  await page.goto('/preview/settings/connections');
  await expect(page.getByRole('heading',{name:'Your learning, with a clear source.'})).toBeVisible();
  await expect(page.getByText('Logged by you',{exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Learning platforms',exact:true})).toBeVisible();
  const platforms=page.getByRole('list').filter({has:page.getByRole('heading',{name:'Coursera',exact:true})});
  await expect(platforms.getByRole('listitem')).toHaveCount(5);
  await expect(page.getByText('Access required',{exact:true})).toHaveCount(2);
  await expect(page.getByRole('button',{name:/^Connect|^Sync/})).toHaveCount(0);
  await expect(page.getByText('5 XP once',{exact:true})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('link',{name:'Go to My Courses'}).click();
  await expect(page).toHaveURL(/\/preview\/courses$/);
  await expect(page.getByRole('heading',{name:'UX Design',exact:true})).toBeVisible();
});

test('manual course progress links to source settings and settings navigation still works', async ({page}) => {
  await page.goto('/preview/courses');
  await page.getByRole('link',{name:'About progress sources'}).click();
  await expect(page).toHaveURL(/\/preview\/settings\/connections$/);
  const tabs=page.getByRole('navigation',{name:'Settings sections'});
  await expect(tabs.getByRole('link',{name:'Learning platforms'})).toHaveAttribute('aria-current','page');
  await tabs.getByRole('link',{name:'Learning preferences',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Your learning routine'})).toBeVisible();
  await page.getByRole('button',{name:'45 min',exact:true}).click();
  await page.getByRole('button',{name:'Save changes',exact:true}).click();
  await expect(page.locator('.settings-saved')).toContainText('Learning preferences saved.');
});

test('real connection route is private and client claims cannot ingest provider XP', async ({request}) => {
  const protectedPage=await request.get('/settings/connections',{maxRedirects:0});
  expect(protectedPage.status()).toBe(307);
  expect(protectedPage.headers().location).toContain('/log-in');
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const external=await request.delete('/api/integrations',{headers:{Origin:'https://untrusted.example'},data:{id}});
  expect(external.status()).toBe(403);
  const signedOut=await request.delete('/api/integrations',{headers:{Origin:'http://127.0.0.1:3000'},data:{id}});
  expect(signedOut.status()).toBe(401);
  expect(signedOut.headers()['cache-control']).toBe('private, no-store');
  const forgedEvent=await request.post('/api/integrations',{headers:{Origin:'http://127.0.0.1:3000'},data:{module:'typed-topic',points:5}});
  expect(forgedEvent.status()).toBe(405);
});
