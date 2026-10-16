import { test, expect } from '@playwright/test';
const course = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const expired = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const completed = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const future = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const fixture = { profile: { display_name:'Learner', timezone:'Africa/Mogadishu', onboarding_step:4, interests:[], learning_goal:null, daily_goal_minutes:30 }, courses:[{id:course,title:'UX Design',platform:'Coursera',url:'https://www.coursera.org/learn/ux',total_units:4}], sessions:[
 {id:expired,course_id:course,topic:'Understand user needs',scheduled_at:'2026-10-13T17:00:00Z',planned_minutes:60,completed_at:null,actual_minutes:0,completed_units:0,completed_date:null},
 {id:completed,course_id:course,topic:'Research practice',scheduled_at:'2026-10-12T17:00:00Z',planned_minutes:30,completed_at:'2026-10-12T17:20:00Z',actual_minutes:20,completed_units:1,completed_date:'2026-10-12',reflection:'Interview before proposing a solution.'},
 {id:future,course_id:course,topic:'Future practice',scheduled_at:'2026-10-15T17:00:00Z',planned_minutes:30,completed_at:null,actual_minutes:0,completed_units:0,completed_date:null},
], rests:[] };
test.beforeEach(async ({page}) => {
 await page.clock.install({ time:new Date('2026-10-14T06:00:00Z') });
 await page.addInitScript(data => { if (!localStorage.getItem('stride-preview-v1')) localStorage.setItem('stride-preview-v1',JSON.stringify(data)); },fixture);
});
test('expired plans have honest summaries and history keeps only past sessions', async ({page}) => {
 await page.goto('/preview/planner');
 await expect(page.locator('.planner-summary')).toContainText('1 session planned');
 await page.getByRole('link',{name:'Session history',exact:true}).click();
 await expect(page.locator('.history-row')).toHaveCount(2);
 await expect(page.getByRole('region',{name:'Learning totals'})).toContainText('20 minutes studied');
 await page.getByRole('button',{name:'Expired',exact:true}).click();
 await expect(page.locator('.history-row')).toHaveCount(1);
 await page.locator('.history-row').click();
 await expect(page.getByRole('heading',{name:'Session summary.'})).toBeVisible();
 await expect(page.getByRole('region',{name:'Session outcome'})).toContainText('0 XP');
 await expect(page.getByRole('link',{name:'Start study session',exact:true})).toHaveCount(0);
 await page.reload();
 await expect(page.locator('.planner-status-expired')).toHaveText('Expired');
 await page.goto(`/preview/planner/${completed}`);
 await expect(page.getByRole('region',{name:'Session outcome'})).toContainText('20 min');
 await expect(page.getByRole('region',{name:'Session outcome'})).toContainText('0 XP');
 await expect(page.getByText(fixture.sessions[1].reflection!,{exact:true})).toBeVisible();
});
test('planning again preserves the expired session and earns no progress', async ({page}) => {
 await page.goto(`/preview/planner/${expired}`);
 await page.getByRole('link',{name:'Plan again',exact:true}).click();
 await expect(page.getByLabel('Course',{exact:true})).toHaveValue(course);
 await page.locator('input[type="date"]').fill('2026-10-16');
 await page.getByRole('button',{name:'Schedule session',exact:true}).click();
 await expect(page).toHaveURL(/\/preview\/planner\?date=/);
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-preview-v1')!));
 expect(saved.sessions).toHaveLength(4);
 expect(saved.sessions.find((s:{id:string})=>s.id===expired)).toEqual(fixture.sessions[0]);
 expect(saved.sessions.filter((s:{completed_at:string|null})=>s.completed_at)).toHaveLength(1);
 await page.getByRole('link',{name:'Session history',exact:true}).click();
 await expect(page.locator('.history-row')).toHaveCount(2);
});

test('session scrollbar stays visible and supports dragging and keyboard scrolling', async ({page}) => {
 await page.goto(`/preview/planner/${expired}`);
 const viewport=page.getByRole('region',{name:'Session details content',exact:true});
 const thumb=page.locator('.planner-session-scroll [data-slot="scroll-area-thumb"]');
 await expect(thumb).toBeVisible();
 await page.mouse.move(0,0);
 await page.waitForTimeout(900);
 await expect(thumb).toBeVisible();
 const box=await thumb.boundingBox();
 const card=await page.locator('.planner-session-scroll').boundingBox();
 expect(box!.x).toBeGreaterThan(card!.x+card!.width-16);
 expect(box!.x+box!.width).toBeLessThanOrEqual(card!.x+card!.width);
 if(page.viewportSize()!.width>900) {
  const support=await page.locator('.planner-detail-columns > .planner-side').boundingBox();
  expect(card!.x+card!.width).toBeLessThan(support!.x);
 }
 await page.mouse.move(box!.x+box!.width/2,box!.y+Math.min(12,box!.height/2));
 await page.mouse.down();
 await page.mouse.move(box!.x+box!.width/2,box!.y+110,{steps:8});
 await page.mouse.up();
 await expect.poll(()=>viewport.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
 await viewport.focus();
 await page.keyboard.press('Home');
 await expect.poll(()=>viewport.evaluate(el=>el.scrollTop)).toBe(0);
 await viewport.hover();
 await page.mouse.wheel(0,200);
 await expect.poll(()=>viewport.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
 await viewport.focus();
 await page.keyboard.press('Home');
 await expect.poll(()=>viewport.evaluate(el=>el.scrollTop)).toBe(0);
 await page.keyboard.press('PageDown');
 await expect.poll(()=>viewport.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
 await expect(thumb).toBeVisible();
 await page.getByRole('link',{name:'View course details',exact:true}).scrollIntoViewIfNeeded();
 await expect(page.getByRole('link',{name:'View course details',exact:true})).toBeInViewport();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-preview-v1')!));
 expect(saved.sessions).toEqual(fixture.sessions);
});
