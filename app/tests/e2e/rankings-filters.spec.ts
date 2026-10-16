import {test,expect} from '@playwright/test';
const owner='00000000-0000-4000-8000-000000000001',python='17000000-0000-4000-8000-000000000010',dataGroup='17000000-0000-4000-8000-000000000011';
const fixture={profile:{display_name:'Learner',timezone:'Africa/Mogadishu',onboarding_step:4,interests:[],learning_goal:null,daily_goal_minutes:30},courses:[],sessions:[],rests:[]};
const groups={circles:[{id:python,owner_id:owner,name:'Python learners',topic:'Computer Science',description:'Practice',visibility:'private',program_type:'course',program_name:'Python',program_url:null},{id:dataGroup,owner_id:owner,name:'Data learners',topic:'Data Science',description:'Practice',visibility:'private',program_type:'certificate',program_name:'Data',program_url:null}],members:[{circle_id:python,user_id:owner},{circle_id:dataGroup,user_id:owner}],posts:[],resources:[]};
test('ranking periods and scope/field/group filters persist together and show honest empty states',async({page})=>{
 await page.clock.setFixedTime(new Date('2026-10-12T18:00:00Z'));
 await page.addInitScript(({fixture,groups})=>{if(!localStorage.getItem('stride-preview-v1'))localStorage.setItem('stride-preview-v1',JSON.stringify(fixture));if(!localStorage.getItem('stride-community-v1'))localStorage.setItem('stride-community-v1',JSON.stringify(groups));},{fixture,groups});
 await page.setViewportSize({width:1536,height:1024});await page.goto('/preview/rankings/all-time');
 const periods=page.getByRole('navigation',{name:'Ranking period'});
 await expect(periods.getByRole('link')).toHaveCount(4);
 await periods.getByRole('link',{name:'Today',exact:true}).click();await expect(page).toHaveURL(/period=today/);await expect(page.locator('.rankings-empty')).toBeVisible();await expect(page.locator('.ranking-row')).toHaveCount(0);
 await periods.getByRole('link',{name:'This month (October)',exact:true}).click();await page.getByLabel('Field',{exact:true}).selectOption('Computer Science');await page.getByLabel('Rankings for').selectOption('circles');
 await expect(page).toHaveURL(/period=month/);await expect(page.getByLabel('Study group',{exact:true})).toHaveValue(python);await expect(page.getByLabel('Study group',{exact:true}).locator('option')).toHaveCount(2);
 await page.reload();await expect(periods.getByRole('link',{name:'This month (October)'})).toHaveAttribute('aria-current','page');await expect(page.getByLabel('Field',{exact:true})).toHaveValue('Computer Science');await expect(page.getByLabel('Rankings for')).toHaveValue('circles');
 await page.getByLabel('Field',{exact:true}).selectOption('Data Science');await expect(page.getByLabel('Study group',{exact:true})).toHaveValue(dataGroup);
 await periods.getByRole('link',{name:'All time',exact:true}).click();await expect(page).toHaveURL(/circles\/all-time/);await expect(page.getByLabel('Field',{exact:true})).toHaveValue('Data Science');
 await page.getByLabel('Field',{exact:true}).selectOption('Business');await expect(page.getByLabel('Study group',{exact:true})).toBeDisabled();await expect(page.locator('.rankings-empty')).toContainText('Choose another field');
 await page.getByLabel('Field',{exact:true}).selectOption('all');await expect(page.getByLabel('Study group',{exact:true})).toBeEnabled();await page.getByLabel('Study group',{exact:true}).selectOption(dataGroup);
 await page.getByLabel('Rankings for').selectOption('learners');await expect(page).toHaveURL(/\/rankings\/all-time\?period=all-time$/);await expect(page.locator('.ranking-row')).toHaveCount(0);
 await periods.getByRole('link',{name:'This week',exact:true}).click();await expect(page.locator('.ranking-row')).toHaveCount(0);
 await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:'/tmp/stride-rankings-filters.png',fullPage:true});
 for(const width of [1536,1280,1024]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
});
