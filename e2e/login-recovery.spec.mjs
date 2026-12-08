import {captureBrowserEvidence} from '../scripts/ci/capture-evidence.mjs';
import {test,expect} from '@playwright/test';
async function setup(page,opts={}){
 const s={claims:0,logins:0,passwords:[],recoveries:[],errors:[],authenticated:false};if(opts.delayConfig)s.configPromise=new Promise(r=>{s.releaseConfig=r;});page.on('pageerror',e=>s.errors.push(e.message));
 await page.route('**/api/**',async route=>{const req=route.request(),path=new URL(req.url()).pathname.replace('/api/business',''),b=req.postDataJSON();const send=(data,status=200)=>route.fulfill({status,json:{...data,trace_id:'I-SYNTHETIC'}});
  if(path==='/config'){if(opts.delayConfig)await s.configPromise;return send(opts.configFailure?{error:{code:'UPSTREAM_UNAVAILABLE'}}:{activation_available:opts.available===true,...(opts.publicDemo?{public_demo_login:opts.publicDemo}:{})},opts.configFailure?503:200);}
  if(path==='/login'){s.logins++;return send({error:{code:'AUTHENTICATION_REQUIRED'}},401);}
  if(path==='/me')return s.authenticated?send({user:{id:'synthetic',email:'synthetic@example.invalid'},member:{id:'synthetic-member',display_name:'合成帳號',is_admin:true,systems:['lms','lab','request'],pages:['dashboard'],permissions:[]}}):send({error:{code:'AUTHENTICATION_REQUIRED'}},401);
  if(path==='/snapshot')return send({data:{members:[],roles:[],requests:[],trials:[],equipment:[],materials:[],schedules:[],sites:[],departments:[],reports:[]}});
  if(path==='/claim'){s.claims++;if(opts.invalidClaim)return send({error:{code:'AUTHENTICATION_REQUIRED'}},401);s.authenticated=true;return send({authenticated:true});}
  if(path==='/password'){s.passwords.push(b);s.authenticated=false;return send({password_updated:true,signed_out:true});}
  if(path==='/recover'){s.recoveries.push(b);if(opts.delayRecovery)await new Promise(r=>{s.releaseRecovery=r;});if(opts.unknown)return route.abort('failed');return send({accepted:true},202);}
  return send({error:{code:'NOT_FOUND'}},404);
 });return s;
}
test('active administrator disables activation button and direct signup form',async({page},info)=>{const s=await setup(page);await page.goto('/lms/login');await expect(page.getByRole('button',{name:'啟用帳號',exact:true})).toBeDisabled();await expect(page.getByText('帳號請由管理者建立，並透過啟用信完成設定。')).toBeVisible();await captureBrowserEvidence(page,{path:info.outputPath('login-flask.png'),fullPage:true});await page.goto('/account/activate');await expect(page.getByText('系統已有啟用管理者，請由管理者建立帳號並使用啟用信。')).toBeVisible();await expect(page.getByLabel('電子郵件',{exact:true})).toHaveCount(0);expect(s.errors).toEqual([]);});
test('failed status check keeps activation disabled',async({page})=>{await setup(page,{configFailure:true});await page.goto('/lms/login');await expect(page.getByRole('button',{name:'啟用帳號',exact:true})).toBeDisabled();await page.goto('/account/activate');await expect(page.getByRole('alert')).toContainText('目前無法確認帳號啟用狀態');await expect(page.getByText('系統已有啟用管理者，請由管理者建立帳號並使用啟用信。',{exact:true})).toHaveCount(0);await expect(page.getByLabel('電子郵件',{exact:true})).toHaveCount(0);});
test('real pending load animates orbit and restores brand icon only after settlement',async({page})=>{const s=await setup(page,{delayConfig:true});await page.goto('/lms/login');await expect(page.getByRole('progressbar',{name:'資料載入中'})).toBeVisible();await expect.poll(()=>page.locator('link[rel=icon]').getAttribute('href')).toMatch(/^data:image\/svg\+xml,/);await page.evaluate(()=>{window.iconFrames=0;new MutationObserver(()=>window.iconFrames++).observe(document.querySelector('link[rel=icon]'),{attributes:true,attributeFilter:['href']});});await page.waitForFunction(()=>window.iconFrames>=2);await expect.poll(()=>!!s.releaseConfig).toBe(true);s.releaseConfig();await expect(page.getByRole('progressbar')).toHaveCount(0);await expect(page.locator('link[rel=icon]')).toHaveAttribute('href','/favicon.svg?v=brand-20261129');});
test('forgot password sends one email request and provides inbox instructions',async({page,isMobile},info)=>{const s=await setup(page,{delayRecovery:true});await page.goto('/lms/login');await page.getByRole('button',{name:'忘記密碼？'}).click();await expect(page).toHaveURL(/\/account\/forgot-password$/);await page.getByLabel('登入帳號（電子郵件）').fill('synthetic@example.invalid');await page.getByRole('button',{name:'寄送重設密碼郵件',exact:true}).click();await expect(page.getByRole('button',{name:'寄送中…'})).toBeDisabled();await expect.poll(()=>!!s.releaseRecovery).toBe(true);s.releaseRecovery();await expect(page.getByRole('status')).toContainText('收件匣與垃圾郵件');expect(s.recoveries).toHaveLength(1);expect(s.recoveries[0]).not.toHaveProperty('redirect_to');if(isMobile)expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);await captureBrowserEvidence(page,{path:info.outputPath('reset-mail-request.png'),fullPage:true});expect(s.errors).toEqual([]);});
test('unknown reset-mail acknowledgement locks submit and never automatically resends',async({page})=>{const s=await setup(page,{unknown:true});await page.goto('/account/forgot-password');await page.getByLabel('登入帳號（電子郵件）').fill('synthetic@example.invalid');await page.getByRole('button',{name:'寄送重設密碼郵件',exact:true}).click();await expect(page.getByRole('alert')).toContainText('勿重複送出');await expect(page.getByRole('button',{name:'寄送重設密碼郵件',exact:true})).toBeDisabled();expect(s.recoveries).toHaveLength(1);});
test('recovery email callback removes tokens, sets password and signs out',async({page},info)=>{const s=await setup(page);await page.goto('/account/reset-password#type=recovery&access_token=SYNTHETIC_ACCESS&refresh_token=SYNTHETIC_REFRESH');await expect(page.getByRole('heading',{name:'重設登入密碼'})).toBeVisible();await expect(page.getByLabel('設定密碼',{exact:true})).toBeVisible();expect(s.claims).toBe(1);expect(await page.evaluate(()=>location.hash)).toBe('');await page.getByLabel('設定密碼',{exact:true}).fill('Synthetic-new-password12');await page.getByLabel('確認密碼',{exact:true}).fill('Synthetic-new-password12');await captureBrowserEvidence(page,{path:info.outputPath('reset-password.png'),fullPage:true});await page.getByRole('button',{name:'重設密碼',exact:true}).click();await expect(page.getByRole('status')).toContainText('密碼已重設，請重新登入');expect(s.passwords).toEqual([{password:'Synthetic-new-password12',reset_sessions:true}]);expect(await page.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).not.toMatch(/SYNTHETIC_ACCESS|Synthetic-new-password12/);await page.getByRole('button',{name:'返回登入'}).click();await expect(page).toHaveURL(/\/lms\/login$/);expect(s.errors).toEqual([]);});
test('expired recovery email clears error fragment and prevents password form',async({page})=>{const s=await setup(page);await page.goto('/account/reset-password#error=access_denied&error_code=otp_expired');await expect(page.getByRole('alert')).toContainText('連結已失效或到期');await expect(page.getByLabel('設定密碼',{exact:true})).toHaveCount(0);expect(await page.evaluate(()=>location.hash)).toBe('');expect(s.passwords).toHaveLength(0);});
test('expired email falling back to Site URL offers a fresh request without sending mail',async({page},info)=>{
 const s=await setup(page);
 await page.goto('/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
 await expect(page).toHaveURL(/\/account\/reset-password$/);
 await expect(page.getByRole('heading',{name:'重設登入密碼'})).toBeVisible();
 await expect(page.getByRole('alert')).toContainText('連結已失效或到期');
 await expect(page.getByLabel('設定密碼',{exact:true})).toHaveCount(0);
 expect(s.claims).toBe(0);expect(s.passwords).toHaveLength(0);expect(s.recoveries).toHaveLength(0);
 await captureBrowserEvidence(page,{path:info.outputPath('expired-link-recovery.png'),fullPage:true});
 await page.getByRole('button',{name:'重新申請重設密碼',exact:true}).click();
 await expect(page).toHaveURL(/\/account\/forgot-password$/);
 await expect(page.getByLabel('登入帳號（電子郵件）')).toBeVisible();
 expect(s.recoveries).toHaveLength(0);expect(s.errors).toEqual([]);
});
test('Site URL fallback accepts a recovery callback only after claim succeeds',async({page})=>{
 const s=await setup(page);
 await page.goto('/#type=recovery&access_token=SYNTHETIC_ACCESS&refresh_token=SYNTHETIC_REFRESH');
 await expect(page).toHaveURL(/\/account\/reset-password$/);
 await expect(page.getByLabel('設定密碼',{exact:true})).toBeVisible();
 expect(s.claims).toBe(1);expect(s.passwords).toHaveLength(0);expect(s.recoveries).toHaveLength(0);expect(s.errors).toEqual([]);
});
test('rejected Site URL fallback cannot display the password form',async({page})=>{
 const s=await setup(page,{invalidClaim:true});
 await page.goto('/#type=recovery&access_token=SYNTHETIC_INVALID&refresh_token=SYNTHETIC_INVALID');
 await expect(page.getByRole('alert')).toBeVisible();
 await expect(page.getByLabel('設定密碼',{exact:true})).toHaveCount(0);
 await expect(page).toHaveURL(/\/account\/reset-password$/);
 expect(s.claims).toBe(1);expect(s.passwords).toHaveLength(0);expect(s.recoveries).toHaveLength(0);expect(s.errors).toEqual([]);
});
test('error code alone on Site URL is handled without checking a session',async({page})=>{
 const s=await setup(page);await page.goto('/#error_code=otp_expired');
 await expect(page).toHaveURL(/\/account\/reset-password$/);
 await expect(page.getByRole('alert')).toContainText('連結已失效或到期');
 await expect(page.getByLabel('設定密碼',{exact:true})).toHaveCount(0);
 expect(s.claims).toBe(0);expect(s.passwords).toHaveLength(0);expect(s.errors).toEqual([]);
});
test('ordinary home fragments do not enter account recovery',async({page})=>{
 const s=await setup(page);await page.goto('/#workspaces');
 await expect(page.getByRole('heading',{name:'選擇工作入口'})).toBeVisible();
 await expect(page).toHaveURL(/\/#workspaces$/);
 expect(s.claims).toBe(0);expect(s.passwords).toHaveLength(0);expect(s.recoveries).toHaveLength(0);expect(s.errors).toEqual([]);
});
test('invite callback remains available while self activation is closed',async({page})=>{const s=await setup(page);await page.goto('/account/activate#type=invite&access_token=SYNTHETIC_ACCESS&refresh_token=SYNTHETIC_REFRESH');await expect(page.getByLabel('設定密碼',{exact:true})).toBeVisible();await page.getByLabel('設定密碼',{exact:true}).fill('Synthetic-invite-password12');await page.getByLabel('確認密碼',{exact:true}).fill('Synthetic-invite-password12');await page.getByRole('button',{name:'設定密碼並完成啟用'}).click();await expect(page.getByRole('status')).toContainText('帳號啟用完成');expect(s.passwords[0]).not.toHaveProperty('reset_sessions');expect(s.claims).toBe(1);});

test('other connected login entries share the password recovery action',async({page})=>{const s=await setup(page);for(const path of ['/lab/login','/request/login']){await page.goto(path);await page.getByRole('button',{name:'忘記密碼？'}).click();await expect(page.getByRole('heading',{name:'忘記密碼',exact:true})).toBeVisible();await expect(page).toHaveURL(/\/account\/forgot-password$/);}expect(s.recoveries).toHaveLength(0);expect(s.errors).toEqual([]);});

const publicDemo={email:'experience@example.invalid',password:'Public-demo-password12'};
for(const system of ['lms','request','lab'])test(`${system} pre-fills explicitly public experience credentials without auto login`,async({page})=>{
 const s=await setup(page,{publicDemo});await page.goto(`/${system}/login`);
 await expect(page.getByLabel('登入帳號（電子郵件）',{exact:true})).toHaveValue(publicDemo.email);
 await expect(page.getByLabel('密碼',{exact:true})).toHaveValue(publicDemo.password);
 await expect(page.getByLabel('密碼',{exact:true})).toHaveAttribute('type','password');
 await expect(page.getByText('體驗帳號已填入，按「登入系統」即可開始。')).toBeVisible();
 expect(s.logins).toBe(0);expect(s.errors).toEqual([]);
 expect(await page.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).not.toContain(publicDemo.password);
});
test('late public defaults preserve credentials the visitor is already typing',async({page})=>{
 const s=await setup(page,{publicDemo,delayConfig:true});await page.goto('/lms/login');
 const email=page.getByLabel('登入帳號（電子郵件）',{exact:true}),password=page.getByLabel('密碼',{exact:true});
 await email.fill('personal@example.invalid');await password.fill('Personal-password12');s.releaseConfig();
 await expect(page.getByRole('button',{name:'填入體驗帳號',exact:true})).toBeVisible();
 await expect(email).toHaveValue('personal@example.invalid');await expect(password).toHaveValue('Personal-password12');
 await page.getByRole('button',{name:'填入體驗帳號',exact:true}).click();
 await expect(email).toHaveValue(publicDemo.email);await expect(password).toHaveValue(publicDemo.password);expect(s.logins).toBe(0);expect(s.errors).toEqual([]);
});
test('unconfigured public defaults leave production login fields empty',async({page})=>{
 const s=await setup(page);await page.goto('/lms/login');
 await expect(page.getByRole('button',{name:'啟用帳號',exact:true})).toBeDisabled();
 await expect(page.getByLabel('登入帳號（電子郵件）',{exact:true})).toHaveValue('');
 await expect(page.getByLabel('密碼',{exact:true})).toHaveValue('');
 await expect(page.getByRole('button',{name:'填入體驗帳號',exact:true})).toHaveCount(0);expect(s.logins).toBe(0);expect(s.errors).toEqual([]);
});
