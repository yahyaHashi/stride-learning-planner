import { test, expect } from '@playwright/test';
const courseId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const sessionId='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const key='stride-study-v1:preview';
const fixture={profile:{display_name:'Learner',timezone:'Africa/Mogadishu',onboarding_step:4,interests:[],learning_goal:null,daily_goal_minutes:30},courses:[{id:courseId,title:'Introduction to Python',platform:'Coursera',url:'https://www.coursera.org/learn/python',total_units:10}],sessions:[],rests:[]};
test.beforeEach(async({page})=>{await page.clock.install({time:new Date('2026-10-10T10:00:00Z')});await page.addInitScript(f=>{if(!localStorage.getItem('stride-preview-v1'))localStorage.setItem('stride-preview-v1',JSON.stringify(f));},fixture);page.on('dialog',dialog=>void dialog.accept());});
test('timer start, pause, resume, reload and early summary save actual time once with a reflection',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`/preview/courses/${courseId}`);await page.getByRole('link',{name:'Study session',exact:true}).click();await expect(page.getByRole('heading',{name:'Time to focus.'})).toBeVisible();await expect(page.getByRole('link',{name:'Open course'})).toHaveAttribute('href',fixture.courses[0].url);
 await page.getByPlaceholder('e.g. Practise Python basics').fill('Practise Python basics');await page.getByRole('button',{name:'Start session',exact:true}).click();await page.clock.fastForward(120000);await expect(page.getByRole('timer')).toContainText('28:00');
 await page.getByRole('button',{name:'Pause',exact:true}).click();await page.clock.fastForward(300000);await expect(page.getByRole('timer')).toContainText('28:00');await page.reload();await expect(page.getByRole('button',{name:'Resume',exact:true})).toBeVisible();await expect(page.getByRole('timer')).toContainText('28:00');
 await page.getByRole('button',{name:'Resume',exact:true}).click();await page.clock.fastForward(60000);await page.getByRole('button',{name:'End session',exact:true}).click();await expect(page.locator('.study-summary-stats')).toContainText('3 min');await expect(page.locator('.study-summary-stats')).toContainText('30 min');await page.getByLabel('What would you like to remember?').fill('Practise loops next.');await page.reload();await expect(page.getByLabel('What would you like to remember?')).toHaveValue('Practise loops next.');
 await page.getByRole('button',{name:'Save session',exact:true}).click();await expect(page.getByText('Session saved. Your learning record is up to date.')).toBeVisible();await page.reload();await expect(page.getByRole('button',{name:'Save session',exact:true})).toHaveCount(0);
 const sessions=await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-preview-v1')!).sessions);expect(sessions).toHaveLength(1);expect(sessions[0]).toMatchObject({actual_minutes:3,planned_minutes:30,completed_units:0,reflection:'Practise loops next.'});await page.getByRole('link',{name:'Dashboard',exact:true}).click();await expect(page.getByText('0 XP',{exact:true})).toBeVisible();expect(errors).toEqual([]);
});
test('one timer session saves study time and completed units together without duplicate credit',async({page})=>{
 await page.goto(`/preview/study/${courseId}`);
 await page.getByRole('button',{name:'Start session',exact:true}).click();
 await page.clock.fastForward(120000);
 await page.getByRole('button',{name:'End session',exact:true}).click();
 await page.getByLabel('Units completed in this session').fill('0.5');
 await expect(page.locator('.study-reflection').getByRole('alert')).toContainText('whole number');
 await expect(page.getByRole('heading',{name:'A moment for your learning.'})).toBeVisible();
 await page.getByLabel('Units completed in this session').fill('11');
 await page.getByRole('button',{name:'Save session',exact:true}).click();
 await expect(page.locator('.study-reflection').getByRole('alert')).toContainText('exceed');
 await page.getByLabel('Units completed in this session').fill('1');
 await page.reload();
 await expect(page.getByLabel('Units completed in this session')).toHaveValue('1');
 await page.getByRole('button',{name:'Save session',exact:true}).click();
 await expect(page.getByText('Session saved. Your learning record is up to date.')).toBeVisible();
 await page.reload();
 await expect(page.getByLabel('Units completed in this session')).toBeDisabled();
 const records = await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-preview-v1')!).sessions);
 expect(records).toHaveLength(1); expect(records[0]).toMatchObject({actual_minutes:2,completed_units:1});
 await page.getByRole('link',{name:'Back to course',exact:true}).click();
 await expect(page.locator('.course-statistics')).toContainText('10% logged');
 await expect(page.locator('.course-statistics')).toContainText('2 min');
});
test('full timer completes automatically; unsaved navigation and discard keep planned records intact',async({page})=>{
 await page.goto(`/preview/study/${courseId}`);await page.evaluate(({f,id,c})=>localStorage.setItem('stride-preview-v1',JSON.stringify({...f,sessions:[{id,course_id:c,topic:'Practise Python basics',scheduled_at:'2026-10-10T10:00:00Z',planned_minutes:15,completed_at:null,actual_minutes:0,completed_units:0,completed_date:null}]})),{f:fixture,id:sessionId,c:courseId});await page.goto(`/preview/study/${courseId}?session=${sessionId}`);await page.getByRole('button',{name:'Start session',exact:true}).click();await page.clock.fastForward(900000);await expect(page.getByRole('heading',{name:'A moment for your learning.'})).toBeVisible();await expect(page.locator('.study-summary-stats')).toContainText('15 min');
 await page.getByRole('button',{name:'Plan next session',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('button',{name:'Stay here',exact:true}).click();await page.getByRole('button',{name:'Save session',exact:true}).click();const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-preview-v1')!).sessions);expect(saved).toHaveLength(1);expect(saved[0]).toMatchObject({id:sessionId,actual_minutes:15});
 await page.getByRole('link',{name:'Back to course',exact:true}).click();await page.getByRole('link',{name:'Study session',exact:true}).click();await page.getByRole('button',{name:'Start session',exact:true}).click();await page.getByRole('link',{name:'Dashboard',exact:true}).click();await expect(page.getByRole('heading',{name:'Your timer is still open.'})).toBeVisible();await page.getByRole('button',{name:'Stay here',exact:true}).click();await page.getByRole('button',{name:'End session',exact:true}).click();await page.getByRole('button',{name:'Save session',exact:true}).click();await expect(page.locator('.study-reflection').getByRole('alert')).toContainText('one full minute');await page.getByRole('button',{name:'Discard session',exact:true}).click();await page.getByRole('button',{name:'Confirm discard',exact:true}).click();expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-preview-v1')!).sessions.length)).toBe(1);
});
test('three study screens fit desktop viewports with loaded artwork and primary actions',async({page})=>{
 test.setTimeout(120000);
 for(const [width,height] of [[1536,1024],[1440,900],[1280,720],[1024,768]]){
  await page.setViewportSize({width,height});await page.goto(`/preview/study/${courseId}`);
  for(const state of ['ready','running','summary']) {
   await page.evaluate(({key,state,c})=>{if(state==='ready')localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify({id:'dddddddd-dddd-4ddd-8ddd-dddddddddddd',courseId:c,plannedMinutes:30,topic:'Practise Python basics',elapsedMs:state==='summary'?1800000:300000,startedAt:state==='running'?Date.now():null,status:state,reflection:''}));window.dispatchEvent(new Event('stride-study-change'));},{key,state,c:courseId});
   await expect(page.locator('main h1')).toBeVisible();await page.evaluate(()=>document.fonts.ready);await expect.poll(()=>page.evaluate(()=>[...document.images].filter(i=>i.getClientRects().length>0).every(i=>i.complete&&i.naturalWidth>0))).toBe(true);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight),`Study layout overflow: ${state} at ${width}×${height}`).toBe(true);await expect(page.getByRole('button',{name:state==='ready'?'Start session':state==='running'?'Pause':'Save session',exact:true})).toBeInViewport();
  }
 }
});
test('a due planner session opens its own timer and saving then planning keeps the same course selected',async({page})=>{
 const second='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
 await page.goto('/preview/planner');await page.evaluate(({f,id,c,second})=>localStorage.setItem('stride-preview-v1',JSON.stringify({...f,courses:[{id:second,title:'Design basics',platform:'Coursera',url:null,total_units:null},...f.courses],sessions:[{id,course_id:c,topic:'Practise Python basics',scheduled_at:'2026-10-10T10:00:00Z',planned_minutes:45,completed_at:null,actual_minutes:0,completed_units:0,completed_date:null}]})),{f:fixture,id:sessionId,c:courseId,second});
 await page.goto(`/preview/planner/${sessionId}`);await page.getByRole('link',{name:'Start study session',exact:true}).click();await expect(page.getByLabel('45 min',{exact:true})).toBeChecked();await expect(page.getByPlaceholder('e.g. Practise Python basics')).toHaveValue('Practise Python basics');await page.getByRole('button',{name:'Start session',exact:true}).click();await page.clock.fastForward(60000);
 await page.goto(`/preview/study/${second}`);await expect(page.getByRole('heading',{name:'A session is already open.'})).toBeVisible();await page.getByRole('link',{name:'Return to session',exact:true}).click();await expect(page.getByRole('timer').locator('strong')).toHaveText(/^(43:[0-5][0-9]|44:00)$/);await page.getByRole('button',{name:'Edit intention',exact:true}).click();await page.getByLabel('Session intention',{exact:true}).fill('Practise Python loops');await page.getByRole('button',{name:'Done',exact:true}).click();await page.getByRole('button',{name:'End session',exact:true}).click();await page.getByRole('button',{name:'Plan next session',exact:true}).click();await page.getByRole('button',{name:'Save and continue',exact:true}).click();await expect(page.getByLabel('Course',{exact:true})).toHaveValue(courseId);const records=await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-preview-v1')!).sessions);expect(records).toHaveLength(1);expect(records[0]).toMatchObject({id:sessionId,topic:'Practise Python loops',actual_minutes:1});
});
