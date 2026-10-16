import {test,expect} from '@playwright/test';
const owner='00000000-0000-4000-8000-000000000001';
const fixture={profile:{display_name:'Yahye Abdi Hashi',bio:'Learning every day.',timezone:'Africa/Mogadishu',onboarding_step:4,interests:['technology','business'],learning_goal:null,daily_goal_minutes:30},courses:[],sessions:[],rests:[]};
test.beforeEach(async({page})=>{await page.addInitScript(data=>{if(!localStorage.getItem('stride-preview-v1'))localStorage.setItem('stride-preview-v1',JSON.stringify(data));},fixture);await page.setViewportSize({width:1536,height:1024});});
test('learner names open individual profiles and return to the selected ranking period',async({page})=>{
 await page.goto('/preview/rankings/all-time');await page.getByRole('link',{name:'View Hodan Yusuf Hassan’s profile',exact:true}).click();
 await expect(page).toHaveURL(/\/learners\/37000000-0000-4000-8000-000000000003/);await expect(page.locator('.account-identity h2')).toHaveText('Hodan Yusuf Hassan');await expect(page.locator('.learner-profile-about')).toContainText('Interested in languages');await expect(page.locator('.learner-profile-example')).toBeVisible();await expect(page.getByRole('link',{name:'Edit your profile'})).toHaveCount(0);
 await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:'/tmp/stride-learner-profile.png',fullPage:true});await page.getByRole('link',{name:'Back to rankings'}).click();await expect(page).toHaveURL(/\/rankings\/all-time\?period=all-time/);
 await page.getByRole('link',{name:'View Amina Hassan Ali’s profile',exact:true}).click();await expect(page.locator('.account-identity h2')).toHaveText('Amina Hassan Ali');
});
test('own learner profile uses edited saved details and handles unavailable users',async({page})=>{
 await page.goto('/preview/account/edit');await page.locator('.account-edit-form textarea').fill('I am practising Python and building consistent habits.');await page.getByRole('button',{name:'Save changes',exact:true}).click();await expect(page).toHaveURL(/\/preview\/account$/);
 await page.goto(`/preview/learners/${owner}`);await expect(page.locator('.account-identity h2')).toHaveText(fixture.profile.display_name);await expect(page.locator('.learner-profile-about')).toContainText('practising Python');await expect(page.locator('.account-interest-chips')).toContainText('Computer Science');await expect(page.getByRole('link',{name:'Edit your profile'})).toBeVisible();await page.reload();await expect(page.locator('.learner-profile-about')).toContainText('practising Python');
 await page.goto('/preview/learners/99999999-9999-4999-8999-999999999999');await expect(page.getByRole('heading',{name:'Profile unavailable'})).toBeVisible();
});
