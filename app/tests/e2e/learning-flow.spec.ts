import { test, expect, type Page } from '@playwright/test';
async function rendered(page: Page) {
  await page.evaluate(async () => { await document.fonts.ready; });
  await expect.poll(async () => page.locator('img').evaluateAll(images => images.filter(image => image.getClientRects().length > 0).every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
}
async function begin(page: Page) {
  await page.goto('/preview/sign-up');
  await page.getByLabel('Email', { exact:true }).fill('learner@example.test');
  await page.getByLabel('Password', { exact:true }).fill('test-only-password');
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  await expect(page).toHaveURL('/preview/onboarding/interests');
}
async function skipSetup(page: Page) {
  await begin(page);
  await page.getByRole('button',{name:'Skip to course'}).click();
  await expect(page).toHaveURL('/preview/onboarding/first-course');
  await page.getByRole('button',{name:'I’ll add a course later'}).click();
  await expect(page).toHaveURL('/preview/dashboard');
}
test('complete setup persists choices, supports back and uses actual logged time',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await begin(page);
  await expect(page.getByRole('button',{name:'Continue',exact:true})).toBeDisabled();
  await page.getByRole('button',{name:'Technology',exact:true}).click();
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByRole('radio',{name:/Build a skill/}).click();
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByRole('radio',{name:/15 minutes/}).focus();
  await page.getByRole('radio',{name:/15 minutes/}).press('ArrowDown');
  await expect(page.getByRole('radio',{name:/30 minutes/})).toHaveAttribute('aria-checked','true');
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByRole('link',{name:'← Back',exact:true}).click();
  await expect(page.getByRole('radio',{name:/30 minutes/})).toHaveAttribute('aria-checked','true');
  await page.reload();
  await expect(page.getByRole('radio',{name:/30 minutes/})).toHaveAttribute('aria-checked','true');
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByLabel('Course name', {exact:true}).fill('Introduction to Python');
  await page.getByLabel('Course link (optional)').fill('javascript:alert(1)');
  await page.getByRole('button',{name:'Add course & finish'}).click();
  await expect(page.locator('form').getByRole('alert')).toContainText('valid http or https');
  await page.getByLabel('Course link (optional)').fill('https://www.coursera.org/learn/python');
  await page.getByRole('button',{name:'Add course & finish'}).click();
  await expect(page).toHaveURL('/preview/dashboard');
  await expect(page.getByRole('heading',{name:'Introduction to Python'})).toBeVisible();
  await expect(page.getByRole('link',{name:'Start learning'})).toHaveAttribute('href','https://www.coursera.org/learn/python');
  await expect(page.getByText('0 XP',{exact:true})).toBeVisible();
  await expect(page.getByText('No streak yet',{exact:true})).toBeVisible();
  const stored=await page.evaluate(()=>localStorage.getItem('stride-preview-v1'));
  expect(stored).not.toContain('password'); expect(stored).not.toContain('learner@example.test');
  await page.getByRole('button',{name:'Plan a session',exact:true}).click();
  await page.getByLabel('What will you study?').fill('Variables and expressions');
  await page.getByLabel('Date and time').fill('2027-10-09T09:00');
  await page.getByRole('button',{name:'Save session'}).click();
  await page.getByRole('link',{name:'Planner',exact:true}).click();
  await expect(page.getByText('Variables and expressions',{exact:true}).first()).toBeVisible();
  await page.getByRole('link',{name:'Dashboard',exact:true}).click();
  await expect(page.getByText('0 XP',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Log progress'}).click();
  await page.getByLabel('What will you study?').fill('Python practice');
  await page.getByLabel('Actual minutes studied').fill('20');
  await page.getByRole('button',{name:'Save learning'}).click();
  await expect(page.getByText('0 XP',{exact:true})).toBeVisible();
  await expect(page.getByText('1 day streak',{exact:true})).toBeVisible();
  await expect(page.getByRole('progressbar',{name:'Daily learning goal'})).toHaveAttribute('aria-valuenow','20');
  await page.reload();
  await expect(page.getByText('20 minutes logged',{exact:true})).toBeVisible();
  expect(errors).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('skip states remain empty and optional links are added without a fabricated destination',async({page})=>{
  await skipSetup(page);
  await expect(page.getByRole('button',{name:'Add a course',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Set a learning target'})).toBeVisible();
  await expect(page.getByRole('link',{name:'Start learning'})).toHaveCount(0);
  await page.getByRole('button',{name:'Add a course',exact:true}).click();
  await page.getByLabel('Course name',{exact:true}).fill('My private learning course');
  await page.getByRole('button',{name:'Add course',exact:true}).click();
  await expect(page.getByRole('button',{name:'Add course link'})).toBeVisible();
  await page.getByRole('button',{name:'Add course link'}).click();
  await page.getByLabel('Course link',{exact:true}).fill('https://example.com/learn');
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await expect(page.getByRole('link',{name:'Start learning'})).toHaveAttribute('href','https://example.com/learn');
  await expect(page.getByText('0 XP',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Set a learning target'}).click();
  await page.getByLabel('Daily learning time').selectOption('15');
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await expect(page.getByRole('progressbar',{name:'Daily learning goal'})).toHaveAttribute('aria-valuemax','15');
});

test('skipping later setup keeps saved interests and offers an optional first course',async({page})=>{
  await begin(page);
  await page.getByRole('button',{name:'Technology',exact:true}).click();
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(page).toHaveURL('/preview/onboarding/goal');
  await page.getByRole('button',{name:'Skip to course'}).click();
  await expect(page).toHaveURL('/preview/onboarding/first-course');
  await expect(page.getByLabel('Course name',{exact:true})).toBeVisible();
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('stride-preview-v1') ?? '{}').profile);
  expect(profile.interests).toEqual(['technology']);
  expect(profile.learning_goal).toBeNull();
  expect(profile.daily_goal_minutes).toBeNull();
  await page.getByRole('button',{name:'I’ll add a course later'}).click();
  await expect(page).toHaveURL('/preview/dashboard');
});

test('real auth never falls through to preview and route guards reject incomplete access',async({page,request})=>{
  await page.goto('/dashboard'); await expect(page).toHaveURL('/log-in');
  await page.goto('/preview/onboarding/first-course'); await expect(page).toHaveURL('/preview/onboarding/interests');
  await page.goto('/sign-up');
  await expect(page.getByRole('button',{name:'Create account',exact:true})).toBeVisible();
  await expect(page).toHaveURL('/sign-up');
  // Configured projects can create real accounts: guard testing must not send signup emails.
  const unsigned = await request.post('/api/learning', {
    headers:{origin:'http://127.0.0.1:3000'},
    data:{action:'course',title:'Unauthenticated write attempt',platform:'Coursera',url:null},
  });
  expect([401,503]).toContain(unsigned.status());
  for (const endpoint of ['/api/auth/sign-up','/api/onboarding','/api/learning']) {
    const response=await request.post(endpoint,{headers:{origin:'https://example.org'},data:{}}); expect(response.status()).toBe(403);
  }
});

test('seven reference screens render and adapt at desktop, tablet and phone sizes',async({page},info)=>{
  test.setTimeout(120000);
  if (info.project.name !== 'desktop') { test.skip(); return; }
  const errors:string[]=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:1536,height:1024});
  await page.goto('/preview/sign-up'); await expect(page.getByRole('heading',{level:1})).toBeVisible();
  await rendered(page);
  await page.screenshot({path:'/tmp/stride-screen-01.png',fullPage:true});
  await page.getByRole('link',{name:'Log in',exact:true}).click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Welcome back.');
  await rendered(page);
  await page.screenshot({path:'/tmp/stride-screen-02.png',fullPage:true});
  await begin(page);
  await page.getByRole('button',{name:'Technology',exact:true}).click(); await page.getByRole('button',{name:'Design',exact:true}).click();
  await rendered(page);
  await page.screenshot({path:'/tmp/stride-screen-03.png',fullPage:true});
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(page).toHaveURL('/preview/onboarding/goal');
  await page.getByRole('radio',{name:/Build a skill/}).click();
  await expect(page.getByRole('radio',{name:/Build a skill/})).toHaveAttribute('aria-checked','true');
  await rendered(page);
  await page.screenshot({path:'/tmp/stride-screen-04.png',fullPage:true});
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(page).toHaveURL('/preview/onboarding/study-time');
  await page.getByRole('radio',{name:/30 minutes/}).click();
  await expect(page.getByRole('radio',{name:/30 minutes/})).toHaveAttribute('aria-checked','true');
  await rendered(page);
  await page.screenshot({path:'/tmp/stride-screen-05.png',fullPage:true});
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Add your first course');
  await rendered(page);
  await page.screenshot({path:'/tmp/stride-screen-06.png',fullPage:true});
  await page.getByLabel('Course name',{exact:true}).fill('Introduction to Python'); await page.getByLabel('Course link (optional)').fill('https://www.coursera.org/learn/python');
  await page.getByRole('button',{name:'Add course & finish'}).click(); await expect(page).toHaveURL('/preview/dashboard');
  await rendered(page);
  await page.screenshot({path:'/tmp/stride-screen-07.png',fullPage:true});
  for (const [width,height] of [[1536,1024],[1280,720],[1024,768],[768,1024],[390,844],[375,667],[320,568]]) {
    await page.setViewportSize({width,height});
    for (const route of ['sign-up','log-in','onboarding/interests','onboarding/goal','onboarding/study-time','onboarding/first-course','dashboard']) {
      await page.goto(`/preview/${route}`); await expect(page.getByRole('heading',{level:1})).toBeVisible();
      const fits = await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
      expect(fits,`Horizontal overflow: ${route} at ${width}`).toBe(true);
      if (route === 'dashboard' && width <= 900) {
        // Touch layouts use natural document scrolling. The last action must
        // remain reachable above the persistent bottom navigation.
        const lastAction = page.locator('.community-card a').last();
        await lastAction.scrollIntoViewIfNeeded();
        await expect(lastAction).toBeInViewport({ ratio: 1 });
        const actionBox = await lastAction.boundingBox();
        const navBox = await page.getByRole('navigation', { name: 'Main navigation' }).boundingBox();
        expect(actionBox!.y + actionBox!.height).toBeLessThanOrEqual(navBox!.y);
      } else if (width > 900) {
        expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),`Page scroll: ${route} at ${width}×${height}`).toBe(true);
      }
      const primary=page.locator('.auth-form > .primary-button, .onboarding-content form > .primary-button');
      if (await primary.count()) {
        if (width <= 900) await primary.scrollIntoViewIfNeeded();
        await expect(primary).toBeInViewport({ratio:1});
      }
      await rendered(page);
      expect(await page.evaluate(() => Array.from(document.fonts).filter(font => font.status === 'loaded').length)).toBeGreaterThanOrEqual(2);
      if (width===390 || width===768) await page.screenshot({path:`/tmp/stride-${route.replaceAll('/','-')}-${width}.png`,fullPage:true});
    }
  }
  expect(errors).toEqual([]);
});
