import {test,expect} from '@playwright/test';
import {workspaceFixture} from './fixtures/workspace-design.mjs';
test.setTimeout(90000);
const me={user:{id:'ad000000-0000-4000-8000-000000000001',email:'preview@example.invalid'},member:{id:'ad000000-0000-4000-8000-000000000001',display_name:'Administrator',is_admin:true,systems:['lms','lab','request'],pages:['dashboard','requests','schedule','equipment','archive','settings'],permissions:[]}};
const answer=(route,data,status=200)=>route.fulfill({status,json:data});
const ready=page=>expect(page.getByRole('heading',{name:'Dashboard',exact:true})).toBeVisible({timeout:45000});

test('an authenticated startup recovers from one failed read without logging in or writing business data',async({page})=>{
 const s=await workspaceFixture(page);let calls=0;await page.route('**/api/business/me',route=>++calls===1?answer(route,{error:{code:'UPSTREAM_UNAVAILABLE'}},503):answer(route,me));await page.goto('/lms/dashboard');await ready(page);expect(calls).toBe(3);expect(s.writes).toEqual([]);expect(s.errors).toEqual([]);
});
test('persistent startup failure offers a working retry and preserves the route',async({page})=>{
 const s=await workspaceFixture(page);let fail=true,calls=0;await page.route('**/api/business/me',route=>{calls++;return fail?answer(route,{error:{code:'UPSTREAM_UNAVAILABLE'}},503):answer(route,me);});await page.goto('/lms/dashboard?filter=urgent#details');await expect(page.getByRole('heading',{name:'Unable to open the application',exact:true})).toBeVisible({timeout:45000});expect(calls).toBe(2);await expect(page.getByRole('alert')).toContainText('UPSTREAM_UNAVAILABLE');await expect(page.getByRole('button',{name:'Sign in again',exact:true})).toBeVisible();fail=false;await page.getByRole('button',{name:'Try again',exact:true}).click();await ready(page);await expect(page).toHaveURL(/\/lms\/dashboard\?filter=urgent#details$/);expect(s.writes).toEqual([]);
});
test('an uncertain refresh is not repeated during startup',async({page})=>{
 await workspaceFixture(page);let reads=0,refreshes=0;await page.route('**/api/business/me',route=>{reads++;return answer(route,{error:{code:'SESSION_REFRESH_REQUIRED'}},401);});await page.route('**/api/business/refresh',route=>{refreshes++;return answer(route,{error:{code:'WRITE_OUTCOME_UNKNOWN'},outcome_unknown:true},503);});await page.goto('/lms/dashboard');await expect(page.getByRole('heading',{name:'Unable to open the application',exact:true})).toBeVisible({timeout:45000});await expect(page.getByRole('alert')).toContainText('WRITE_OUTCOME_UNKNOWN');expect(reads).toBe(1);expect(refreshes).toBe(1);
});
test('an obsolete application module reloads the current version once',async({page})=>{
 const s=await workspaceFixture(page);let modules=0;await page.route('**/src/PreferenceRoot.jsx*',route=>++modules===1?route.fulfill({status:503,contentType:'text/javascript',body:''}):route.continue());await page.goto('/lms/dashboard?filter=urgent#details');await ready(page);expect(modules).toBe(2);await expect(page).toHaveURL(/\/lms\/dashboard\?filter=urgent#details$/);expect(s.writes).toEqual([]);expect(s.errors).toEqual([]);
});
test('a continuously unavailable module stops automatic reload and shows recovery controls',async({page})=>{
 await workspaceFixture(page);let modules=0;await page.route('**/src/PreferenceRoot.jsx*',route=>{modules++;return route.fulfill({status:503,contentType:'text/javascript',body:''});});await page.goto('/lms/dashboard');await expect(page.getByRole('heading',{name:'Unable to open the application',exact:true})).toBeVisible({timeout:45000});await expect(page.getByRole('alert')).toContainText('APP_VERSION_UNAVAILABLE');expect(modules).toBe(2);await expect(page.getByRole('button',{name:'Try again',exact:true})).toBeEnabled();
});
test('signing in again clears only the current session and opens the original login portal',async({page})=>{
 await workspaceFixture(page);let loggedOut=false,logouts=0;await page.route('**/api/business/me',route=>answer(route,{error:{code:loggedOut?'AUTHENTICATION_REQUIRED':'UPSTREAM_UNAVAILABLE'}},loggedOut?401:503));await page.route('**/api/business/logout',route=>{logouts++;loggedOut=true;return answer(route,{signed_out:true,server_session_revoked:true});});await page.route('**/api/business/config',route=>answer(route,{activation_available:false}));await page.goto('/request/dashboard');await expect(page.getByRole('heading',{name:'Unable to open the application',exact:true})).toBeVisible({timeout:45000});await page.getByRole('button',{name:'Sign in again',exact:true}).click();await expect(page.getByLabel('Sign-in account (email)',{exact:true})).toBeVisible({timeout:45000});await expect(page).toHaveURL(/\/request\/login$/);expect(logouts).toBe(1);
});
