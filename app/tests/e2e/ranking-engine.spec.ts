import { test,expect } from '@playwright/test';
const owner='00000000-0000-4000-8000-000000000001',peer='00000000-0000-4000-8000-000000000002',group='18000000-0000-4000-8000-000000000001',post='21000000-0000-4000-8000-000000000001';
const learning={profile:{display_name:'Learner',timezone:'UTC',onboarding_step:4,interests:[],learning_goal:null,daily_goal_minutes:30},courses:[],sessions:[],rests:[]};
const community={circles:[{id:group,owner_id:peer,name:'Study partners',topic:'Data Science',description:'Learn together',visibility:'private',program_type:'course',program_name:'Data',program_url:null}],members:[{circle_id:group,user_id:owner},{circle_id:group,user_id:peer}],posts:[{id:post,circle_id:group,user_id:peer,title:'A useful question',body:'How can we practice this topic?',kind:'question',created_at:'2026-10-15T12:00:00Z',parent_id:null}],resources:[],bookmarks:[]};
test.beforeEach(async({page})=>{await page.addInitScript(({learning,community})=>{if(!localStorage.getItem('stride-preview-v1'))localStorage.setItem('stride-preview-v1',JSON.stringify(learning));if(!localStorage.getItem('stride-community-v1'))localStorage.setItem('stride-community-v1',JSON.stringify(community));},{learning,community});});
test('helpful marks persist, toggle once and cannot be self-awarded',async({page})=>{
 await page.goto(`/preview/community/${group}/posts/${post}`);
 const button=page.getByRole('button',{name:'Helpful · 0',exact:true});await button.click();
 await expect(page.getByRole('button',{name:'Marked helpful · 1',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.reload();await page.getByRole('button',{name:'Marked helpful · 1',exact:true}).click();await expect(button).toHaveAttribute('aria-pressed','false');
 await page.evaluate(({post,owner})=>{const data=JSON.parse(localStorage.getItem('stride-community-v1')!);data.posts.find((p:{id:string})=>p.id===post).user_id=owner;localStorage.setItem('stride-community-v1',JSON.stringify(data));},{post,owner});
 await page.reload();await expect(page.getByRole('button',{name:/Helpful ·/i})).toHaveCount(0);await expect(page.getByText('Helpful · 0',{exact:true})).toBeVisible();
});
test('rankings explain the agreed values, privacy choice and scoring transition',async({page})=>{
 await page.goto('/preview/rankings');await expect(page.getByText('Sample standings',{exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'How XP is calculated',exact:true}).click();
 const dialog=page.getByRole('dialog');await expect(dialog).toContainText('5 XP/day');await expect(dialog).toContainText('8 XP/item');await expect(dialog).toContainText('15 XP once');await expect(dialog).toContainText('A typed topic or logged unit is not a confirmed module');
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'Join rankings',exact:true}).click();await expect(page.getByRole('button',{name:'Leave rankings',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('ranking API rejects unsigned participation and cross-origin changes',async({request})=>{
 expect((await request.get('/api/rankings')).status()).toBe(401);
 expect((await request.patch('/api/rankings',{headers:{Origin:'https://example.invalid'},data:{enabled:true}})).status()).toBe(403);
 expect((await request.patch('/api/rankings',{headers:{Origin:'http://127.0.0.1:3000'},data:{enabled:true}})).status()).toBe(401);
});
