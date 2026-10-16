import { test, expect } from '@playwright/test';

const circleId='17000000-0000-4000-8000-000000000001';
const root=`/preview/community/${circleId}`;
const fixture={profile:{display_name:'Learner',timezone:'Africa/Mogadishu',onboarding_step:4,interests:[],learning_goal:null,daily_goal_minutes:30},courses:[],sessions:[],rests:[]};

test('joining a preview circle unlocks posts, resources and group plans that survive reload',async({page},testInfo)=>{
 test.skip(testInfo.project.name!=='desktop','Desktop circle workspace');
 await page.clock.setFixedTime(new Date('2026-10-12T12:00:00Z'));
 await page.addInitScript(data=>{if(!localStorage.getItem('stride-preview-v1'))localStorage.setItem('stride-preview-v1',JSON.stringify(data));},fixture);
 await page.setViewportSize({width:1536,height:1024});
 await page.goto(root);
 await expect(page.getByRole('heading',{name:'Somali Computer Science Study Group',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Question',exact:true})).toBeDisabled();
 await expect(page.getByText('0 members · Public group')).toBeVisible();
 await page.getByRole('tab',{name:'Resources',exact:true}).click();
 await expect(page.locator('.circle-workspace-empty')).toContainText('Join this group');
 await page.getByRole('button',{name:'Join group',exact:true}).click();
 await expect(page.getByText('1 member · Public group')).toBeVisible();
 await expect(page.getByRole('button',{name:'Question',exact:true})).toBeEnabled();
 await page.getByRole('button',{name:'Question',exact:true}).click();
 await page.getByLabel('Title',{exact:true}).fill('How can I practise Python loops?');
 await page.getByRole('textbox',{name:'Details',exact:true}).fill('I understand the examples, but would like a small exercise to try.');
 await page.getByRole('button',{name:'Post question',exact:true}).click();
 await page.getByRole('link',{name:'Back to discussions',exact:true}).click();
 await expect(page.locator('.circle-workspace-posts')).toContainText('How can I practise Python loops?');
 await page.getByRole('tab',{name:'Resources',exact:true}).click();
 await page.getByRole('link',{name:'Add resource',exact:true}).click();
 await page.getByLabel('Title',{exact:true}).fill('Python documentation');
 await page.getByLabel('URL',{exact:true}).fill('https://docs.python.org/3/tutorial/');
 await page.getByRole('button',{name:'Share resource',exact:true}).click();
 await page.goto(root);
 await page.getByRole('link',{name:'Plan a group session',exact:true}).click();
 await page.getByLabel('Session title',{exact:true}).fill('Practise loops together');
 await page.getByLabel('Learning focus',{exact:true}).fill('Try loop exercises and discuss solutions.');
 await page.getByLabel('Date',{exact:true}).fill('2026-10-14');
 await page.getByRole('button',{name:'Schedule session',exact:true}).click();
 await expect(page.locator('main h1')).toHaveText('Practise loops together');
 await page.goto(root);
 await page.reload();
 await expect(page.locator('.circle-workspace-side')).toContainText('Practise loops together');
 await expect(page.locator('.circle-workspace-side')).toContainText('1 useful resource');
 await expect(page.locator('.circle-workspace-posts')).toContainText('How can I practise Python loops?');
 await page.screenshot({path:'/tmp/stride-circle-workspace.png',fullPage:true});
 for(const width of [1536,1280,1024]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 await page.getByRole('tab',{name:'Members (1)',exact:true}).click();
 await expect(page.locator('.community-members-table')).toContainText('You');
 const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-community-v1')!));
 expect(state.posts).toHaveLength(1);expect(state.resources).toHaveLength(1);expect(state.group_sessions).toHaveLength(1);expect(state.members).toHaveLength(1);
 expect(state.circles.find((circle:{id:string})=>circle.id===circleId).example).toBe(true);
});

test('a private circle remains unavailable to a non-member',async({page})=>{
 await page.addInitScript(({fixture,circleId})=>{
  localStorage.setItem('stride-preview-v1',JSON.stringify(fixture));
  localStorage.setItem('stride-community-v1',JSON.stringify({circles:[{id:circleId,owner_id:'00000000-0000-4000-8000-000000000002',name:'Private circle',topic:'Computer Science',description:'Private learning',visibility:'private',program_type:'course',program_name:'Python',program_url:null}],members:[],posts:[],resources:[]}));
 },{fixture,circleId});
 await page.goto(root);await expect(page.getByRole('heading',{name:'Study group unavailable.'})).toBeVisible();
 await page.goto(root+'/posts/new');await expect(page.getByRole('heading',{name:'Study group unavailable.'})).toBeVisible();
});
