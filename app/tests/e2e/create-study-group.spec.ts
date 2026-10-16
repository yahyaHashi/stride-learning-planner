import {test,expect} from '@playwright/test';
const fixture={profile:{display_name:'Learner',timezone:'Africa/Mogadishu',onboarding_step:4,interests:[],learning_goal:null,daily_goal_minutes:30},courses:[{id:'22000000-0000-4000-8000-000000000001',title:'Python for Everybody',platform:'Coursera',url:'https://www.coursera.org/learn/python',total_units:10}],sessions:[],rests:[]};
test.beforeEach(async({page})=>{await page.addInitScript(data=>{if(!localStorage.getItem('stride-preview-v1'))localStorage.setItem('stride-preview-v1',JSON.stringify(data));},fixture);await page.setViewportSize({width:1536,height:1024});});
test('required fields and unsafe links explain errors without creating a group, and drafts can be kept',async({page})=>{
 await page.goto('/preview/community/new');
 await expect(page.getByLabel('Field',{exact:true})).toHaveValue('');
 await expect(page.getByRole('radio',{name:'Private',exact:false})).toBeChecked();
 await page.getByRole('button',{name:'Create study group',exact:true}).click();
 await expect(page.getByLabel('Group name',{exact:true})).toBeFocused();
 await expect(page.getByLabel('Group name',{exact:true})).toHaveAttribute('aria-invalid','true');
 await expect(page.locator('#create-topic-error')).toContainText('Choose the field');
 await page.getByLabel('Group name',{exact:true}).fill('   ');
 await page.getByLabel('Field',{exact:true}).selectOption('Computer Science');
 await page.getByLabel('Course or certificate name',{exact:true}).fill('Python');
 await page.getByRole('button',{name:'Create study group',exact:true}).click();
 expect(await page.evaluate(()=>localStorage.getItem('stride-community-v1'))).toBeNull();
 await page.getByLabel('Group name',{exact:true}).fill('Python learners');
 await page.getByLabel('Learning link (optional)',{exact:true}).fill('javascript:alert(1)');
 await page.getByRole('button',{name:'Create study group',exact:true}).click();
 await expect(page.locator('#create-program_url-error')).toContainText('http or https');
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('button',{name:'Keep editing'}).click();
 await expect(page.getByLabel('Group name',{exact:true})).toHaveValue('Python learners');
 await page.getByRole('button',{name:'Back to Community',exact:true}).click();await page.getByRole('button',{name:'Discard draft'}).click();await expect(page).toHaveURL(/\/preview\/community$/);
});
test('saved course creates a public group once with owner membership, optional invite and no personal progress changes',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/preview/community/new');await page.getByLabel('Group name',{exact:true}).fill('  Somali Python learners  ');await page.getByLabel('Field',{exact:true}).selectOption('Computer Science');
 await page.getByLabel('Use a saved course (optional)',{exact:true}).selectOption(fixture.courses[0].id);
 await expect(page.getByLabel('Course or certificate name',{exact:true})).toHaveValue('Python for Everybody');
 await expect(page.getByLabel('Learning link (optional)',{exact:true})).toHaveValue(fixture.courses[0].url);
 await page.getByRole('radio',{name:'Public',exact:false}).check();
 await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0);});await page.screenshot({path:'/tmp/stride-create-study-group.png',fullPage:true});
 for(const width of [1536,1280,1024]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 await page.getByRole('button',{name:'Create study group',exact:true}).click();await expect(page).toHaveURL(/\/invite$/);
 await page.getByRole('link',{name:'I’ll invite friends later',exact:true}).click();await expect(page.locator('main h1')).toHaveText('Somali Python learners');
 await expect(page.locator('.circle-workspace-members')).toContainText('1 member · Public group');
 await page.reload();await expect(page.locator('main h1')).toHaveText('Somali Python learners');
 const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-community-v1')!));const created=state.circles.filter((g:{example?:boolean})=>!g.example);expect(created).toHaveLength(1);expect(created[0]).toMatchObject({name:'Somali Python learners',program_type:'course',program_name:fixture.courses[0].title,program_url:fixture.courses[0].url,visibility:'public'});expect(state.members.filter((m:{circle_id:string})=>m.circle_id===created[0].id)).toHaveLength(1);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-preview-v1')!))).toEqual(fixture);expect(errors).toEqual([]);
 await page.goto('/preview/community');await page.getByLabel('Search study groups or topics').fill('Somali Python learners');await expect(page.locator('.community-circle-card')).toHaveCount(1);
});
test('private certificate group is saved as private and stays out of public discovery',async({page})=>{
 await page.goto('/preview/community/new');await page.getByLabel('Group name',{exact:true}).fill('Data certificate partners');await page.getByLabel('Field',{exact:true}).selectOption('Data Science');await page.getByRole('radio',{name:'Professional certificate',exact:false}).check();await expect(page.getByLabel('Use a saved course (optional)',{exact:true})).toHaveCount(0);await page.getByLabel('Course or certificate name',{exact:true}).fill('Google Data Analytics');await page.getByRole('button',{name:'Create study group',exact:true}).click();await page.getByRole('link',{name:'I’ll invite friends later'}).click();await expect(page.locator('.circle-workspace-members')).toContainText('Private group');
 await page.goto('/preview/community');await page.getByLabel('Search study groups or topics').fill('Data certificate partners');await expect(page.locator('.community-circle-card')).toHaveCount(0);await page.getByRole('tab',{name:'My groups'}).click();await expect(page.locator('.community-circle-card')).toHaveCount(1);
 const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-community-v1')!));expect(state.circles.find((g:{example?:boolean})=>!g.example)).toMatchObject({visibility:'private',program_type:'certificate',program_url:null});
});
