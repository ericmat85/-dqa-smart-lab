import {parsePublicDemoLogin} from '../../src/publicDemoLogin.mjs';
export function publicDemoLogin(env) {
 if (env.BUSINESS_PUBLIC_DEMO_LOGIN !== 'true') return null;
 return parsePublicDemoLogin({email:env.BUSINESS_PUBLIC_DEMO_EMAIL,password:env.BUSINESS_PUBLIC_DEMO_PASSWORD});
}
