import { test, expect } from '@playwright/test';
const courseId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const sessionId='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const fixture={profile:{display_name:'Learner',timezone:'Africa/Mogadishu',onboarding_step:4,interests:[],learning_goal:null,daily_goal_minutes:30},courses:[{id:courseId,title:'Introduction to Python',platform:'Coursera',url:'https://www.coursera.org/learn/python',total_units:null}],sessions:[],rests:[]};
test.beforeEach(async({page})=>{await page.clock.setFixedTime(new Date('2026-10-06T10:00:00Z'));await page.addInitScript(f=>{if(!localStorage.getItem('stride-preview-v1'))localStorage.setItem('stride-preview-v1',JSON.stringify(f));},fixture);});
test('dashboard quick planning uses the profile timezone',async({page})=>{
 await page.goto('/preview/dashboard');
 await page.getByRole('button',{name:'Plan a session',exact:true}).click();
 await expect(page.getByText('Times shown in Africa/Mogadishu.')).toBeVisible();
 await page.getByLabel('What will you study?',{exact:true}).fill('Timezone check');
 await page.getByLabel('Date and time',{exact:true}).fill('2026-10-07T20:00');
 await page.getByRole('button',{name:'Save session',exact:true}).click();
 await expect(page.getByRole('dialog')).not.toBeVisible();
 const sessions=await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-preview-v1')!).sessions);
 expect(sessions[0].scheduled_at).toBe('2026-10-07T17:00:00.000Z');
});
test('schedule, preview, edit, reload and confirmed cancellation use saved data without earning rewards',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/preview/dashboard');await page.getByRole('link',{name:'Planner',exact:true}).click();await expect(page.getByRole('heading',{name:'Make room for learning.'})).toBeVisible();
 await page.getByRole('button',{name:'Next week',exact:true}).click();await expect(page.getByRole('heading',{name:'12 Oct – 18 Oct 2026'})).toBeVisible();await page.getByRole('button',{name:'Today',exact:true}).click();
 await page.getByRole('link',{name:'Plan a session on 2026-10-07'}).click();await expect(page.getByLabel('Date',{exact:true})).toHaveValue('2026-10-07');
 await page.getByLabel('Start time',{exact:true}).fill('19:00');await page.getByLabel('Session focus (optional)').fill('Practise Python basics');await expect(page.getByText('7:00 PM–7:30 PM',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Schedule session'}).click();await expect(page.getByText('Session scheduled',{exact:true})).toBeVisible();await page.reload();await expect(page.getByRole('link',{name:'View session',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'View session',exact:true}).click();await expect(page.getByRole('heading',{name:'Your next learning session.'})).toBeVisible();await page.getByRole('link',{name:'Edit session',exact:true}).click();await expect(page.getByLabel('Start time',{exact:true})).toHaveValue('19:00');
 await page.getByLabel('Start time',{exact:true}).fill('20:00');await page.getByLabel('45 min',{exact:true}).check();await page.getByRole('button',{name:'Save changes'}).click();await page.getByRole('link',{name:'View session',exact:true}).click();await expect(page.getByText('8:00 PM–8:45 PM',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Cancel session',exact:true}).click();await page.getByRole('button',{name:'Keep session',exact:true}).click();await expect(page.getByRole('dialog')).not.toBeVisible();await page.getByRole('button',{name:'Cancel session',exact:true}).click();await page.getByRole('button',{name:'Confirm cancellation',exact:true}).click();await expect(page.getByRole('heading',{name:'Nothing scheduled yet'})).toBeVisible();
 await page.getByRole('link',{name:'Dashboard',exact:true}).click();await expect(page.getByText('0 XP',{exact:true})).toBeVisible();await expect(page.getByText('No streak yet',{exact:true})).toBeVisible();expect(errors).toEqual([]);
});
test('invalid dates, empty courses and completed sessions cannot be scheduled or edited',async({page})=>{
 await page.goto('/preview/planner/new');await page.getByLabel('Date',{exact:true}).fill('2026-10-05');await page.getByRole('button',{name:'Schedule session'}).click();await expect(page.locator('form').getByRole('alert')).toContainText('future');
 await page.evaluate(f=>localStorage.setItem('stride-preview-v1',JSON.stringify({...f,courses:[]})),fixture);await page.reload();await expect(page.getByRole('link',{name:'Add a course',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Schedule session'})).toBeDisabled();
 await page.evaluate(({f,id,c})=>localStorage.setItem('stride-preview-v1',JSON.stringify({...f,sessions:[{id,course_id:c,topic:'Completed learning',scheduled_at:'2026-10-05T16:00:00Z',planned_minutes:30,completed_at:'2026-10-05T16:30:00Z',actual_minutes:30,completed_units:0,completed_date:'2026-10-05'}]})),{f:fixture,id:sessionId,c:courseId});await page.goto(`/preview/planner/${sessionId}/edit`);await expect(page.getByRole('heading',{name:'Session unavailable.'})).toBeVisible();
});
test('planner screens fit desktop widths and session details scroll naturally',async({page})=>{
 test.setTimeout(120000);
 for(const [width,height] of [[1536,1024],[1440,900],[1280,720],[1024,768]]) {
  await page.setViewportSize({width,height});await page.goto('/preview/planner');
  await page.evaluate(f=>localStorage.setItem('stride-preview-v1',JSON.stringify({...f,sessions:[{id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',course_id:f.courses[0].id,topic:'Practise Python basics',scheduled_at:'2026-10-07T16:00:00Z',planned_minutes:30,completed_at:null,actual_minutes:0,completed_units:0,completed_date:null}]})),fixture);
  for(const route of ['/preview/planner','/preview/planner/new',`/preview/planner/${sessionId}`,`/preview/planner/${sessionId}/edit`]) {
   await page.goto(route);await expect(page.getByRole('heading',{level:1})).toBeVisible();await page.evaluate(()=>document.fonts.ready);
   await expect.poll(()=>page.evaluate(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0))).toBe(true);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   if(route===`/preview/planner/${sessionId}`) {
    expect(await page.locator('.planner-details').evaluate(element=>getComputedStyle(element.parentElement!).overflowY)).toBe('visible');
    const courseLink=page.getByRole('link',{name:'View course details',exact:true});
    await courseLink.scrollIntoViewIfNeeded();
    await expect(courseLink).toBeInViewport();
   } else expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight)).toBe(true);
   const action=route.endsWith('/new')?'Schedule session':route.endsWith('/edit')?'Save changes':null;
   if(action) await expect(page.getByRole('button',{name:action})).toBeInViewport();
  }
 }
});

test('daily, weekday and weekly repeats create only the requested individual sessions', async ({page},testInfo) => {
 test.skip(testInfo.project.name !== 'desktop', 'Desktop planner scope');
 for (const [frequency, start, expected] of [
  ['daily', '2026-10-07', ['2026-10-07','2026-10-08','2026-10-09']],
  ['weekdays', '2026-10-09', ['2026-10-09','2026-10-12','2026-10-13']],
  ['weekly', '2026-10-07', ['2026-10-07','2026-10-14','2026-10-21']],
 ] as const) {
  await page.goto('/preview/planner');
  await page.evaluate(f=>localStorage.setItem('stride-preview-v1',JSON.stringify(f)),fixture);
  await page.goto('/preview/planner/new');
  await page.getByLabel('Date',{exact:true}).fill(start);
  await page.getByLabel('Start time',{exact:true}).fill('19:00');
  await page.getByLabel('Repeat',{exact:true}).selectOption(frequency);
  await page.getByLabel('Number of sessions').selectOption('3');
  await expect(page.getByText('Creates 3 individual sessions at the same local time. You can edit or cancel each one separately.')).toBeVisible();
  await page.getByRole('button',{name:'Schedule 3 sessions'}).click();
  await expect(page.getByText('Sessions scheduled',{exact:true})).toBeVisible();
  await page.reload();
  const sessions = await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-preview-v1')!).sessions);
  expect(sessions.map((s:{scheduled_at:string})=>s.scheduled_at.slice(0,10))).toEqual([...expected]);
  expect(sessions.every((s:{scheduled_at:string;completed_at:null})=>s.scheduled_at.endsWith('T16:00:00.000Z') && s.completed_at===null)).toBe(true);
 }
});
