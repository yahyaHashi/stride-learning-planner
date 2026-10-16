import {chromium} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
const circle='18000000-0000-4000-8000-000000000001',owner='00000000-0000-4000-8000-000000000001',id='30000000-0000-4000-8000-000000000001',root=`http://127.0.0.1:3000/preview/community/${circle}`;
const learning={profile:{display_name:'Learner',timezone:'Africa/Mogadishu',onboarding_step:4,interests:[],learning_goal:null,daily_goal_minutes:30},courses:[],sessions:[],rests:[]};
const community={circles:[{id:circle,owner_id:owner,name:'Our Data Learning Journey',topic:'Data Science',program_type:'certificate',program_name:'Data foundations',program_url:null,description:'',visibility:'private'}],members:[{circle_id:circle,user_id:owner}],posts:[],resources:[],group_sessions:[],group_attendees:[],milestones:[]};
const session={id,circle_id:circle,user_id:owner,title:'Python practice together',focus:'Work through beginner exercises and discuss questions.',scheduled_at:'2026-10-08T17:00:00Z',planned_minutes:45,timezone:'Africa/Mogadishu',meeting_url:null,resource_id:null,created_at:'2026-10-08T12:00:00Z'};
const browser=await chromium.launch();const context=await browser.newContext({viewport:{width:1536,height:1024},deviceScaleFactor:1});const page=await context.newPage();await page.clock.install({time:new Date('2026-10-08T12:00:00Z')});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});
await page.addInitScript(({learning,community})=>{if(!localStorage.getItem('stride-preview-v1'))localStorage.setItem('stride-preview-v1',JSON.stringify(learning));if(!localStorage.getItem('stride-community-v1'))localStorage.setItem('stride-community-v1',JSON.stringify(community));},{learning,community});
const directory=new URL('../../docs/verification/study-plan/',import.meta.url);await mkdir(directory,{recursive:true});const geometry={};
for(const [name,suffix] of [['29-community-study-plan','/study-plan'],['30-plan-group-session','/sessions/new'],['31-group-session-details',`/sessions/${id}`],['32-add-shared-milestone','/milestones/new']]){
 if(name.startsWith('31'))await page.evaluate(({session,owner})=>{const d=JSON.parse(localStorage.getItem('stride-community-v1'));d.group_sessions=[session];d.group_attendees=[{session_id:session.id,user_id:owner}];localStorage.setItem('stride-community-v1',JSON.stringify(d));},{session,owner});
 await page.goto(root+suffix);await page.locator('main h1').waitFor();
 if(name.startsWith('30')){await page.getByLabel('Session title',{exact:true}).fill(session.title);await page.getByLabel('Learning focus',{exact:true}).fill(session.focus);await page.getByLabel('Date',{exact:true}).fill('2026-10-08');}
 if(name.startsWith('32')){await page.getByLabel('Milestone title',{exact:true}).fill('Build our first Python mini-project');await page.getByLabel('Description (optional)',{exact:true}).fill('Apply what we learn by building a simple expense tracker together.');await page.getByLabel('Target date (optional)',{exact:true}).fill('2026-10-15');}
 await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);await page.screenshot({path:fileURLToPath(new URL(name+'.png',directory))});
 geometry[name]=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,boxes:Object.fromEntries(['.group-plan-heading','.group-plan-tabs','.group-plan-grid','.group-session-form','.group-details-grid','.group-milestone-form-grid'].map(s=>{const e=document.querySelector(s),r=e?.getBoundingClientRect();return[s,r?{x:r.x,y:r.y,width:r.width,height:r.height}:null]}))}));
}
await writeFile(new URL('geometry.json',directory),JSON.stringify({geometry,errors},null,2));await browser.close();console.log(JSON.stringify({geometry,errors}));
