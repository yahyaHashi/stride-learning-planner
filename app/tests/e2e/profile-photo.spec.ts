import { test, expect } from '@playwright/test';

test('profile photo APIs require a session and reject foreign uploads', async ({request}) => {
  const read = await request.get('/api/profile/photo?path=another-user/avatar');
  expect(read.status()).toBe(401);
  expect(read.headers()['cache-control']).toContain('no-store');
  const foreign = await request.post('/api/profile/photo',{headers:{origin:'https://example.org'},multipart:{photo:{name:'photo.png',mimeType:'image/png',buffer:Buffer.from('not an image')}}});
  expect(foreign.status()).toBe(403);
  const unsigned = await request.post('/api/profile/photo',{headers:{origin:'http://127.0.0.1:3000'},multipart:{photo:{name:'photo.png',mimeType:'image/png',buffer:Buffer.from('not an image')}}});
  expect(unsigned.status()).toBe(401);
});

test('preview explains photo persistence and keeps profile editing working', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(() => {
    if (!localStorage.getItem('stride-preview-v1')) localStorage.setItem('stride-preview-v1',JSON.stringify({profile:{display_name:'Learner',timezone:'Africa/Mogadishu',onboarding_step:4,interests:[],learning_goal:null,daily_goal_minutes:30},courses:[],sessions:[],rests:[]}));
  });
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/preview/account/edit');
  await expect(page.getByRole('heading',{name:'Edit profile',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Upload photo',exact:true})).toBeDisabled();
  await expect(page.getByText('Sign in to save a profile photo.')).toBeVisible();
  await page.getByLabel('Display name',{exact:true}).fill('Test Learner');
  await page.getByRole('button',{name:'Save changes',exact:true}).click();
  await expect(page.locator('.account-identity h2')).toHaveText('Test Learner');
  await page.reload();
  await expect(page.locator('.account-identity h2')).toHaveText('Test Learner');
  expect(errors).toEqual([]);
});
