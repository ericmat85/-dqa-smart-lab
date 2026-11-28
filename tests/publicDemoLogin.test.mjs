import test from 'node:test';
import assert from 'node:assert/strict';
import {publicDemoLogin} from '../server/business/publicDemoLogin.mjs';
import {parsePublicDemoLogin} from '../src/publicDemoLogin.mjs';
const credentials={email:'experience@example.invalid',password:'Public-demo-password12'};
const configured={BUSINESS_PUBLIC_DEMO_EMAIL:credentials.email,BUSINESS_PUBLIC_DEMO_PASSWORD:credentials.password};
test('public login credentials require an explicit opt-in and never fall back to service secrets',()=>{
 for(const flag of [undefined,'false','1','TRUE'])assert.equal(publicDemoLogin({...configured,BUSINESS_PUBLIC_DEMO_LOGIN:flag}),null);
 assert.equal(publicDemoLogin({BUSINESS_PUBLIC_DEMO_LOGIN:'true',BUSINESS_SUPABASE_SERVICE_ROLE_KEY:'private-service-key'}),null);
});
test('public login exports only the deliberately configured email and password',()=>{
 assert.deepEqual(publicDemoLogin({...configured,BUSINESS_PUBLIC_DEMO_LOGIN:'true',BUSINESS_COOKIE_KEY:'private-cookie-key'}),credentials);
 assert.deepEqual(parsePublicDemoLogin({...credentials,role:'admin',access_token:'private-token'}),credentials);
});
test('invalid public defaults remain unavailable',()=>{
 for(const value of [null,[],{}, {...credentials,email:'invalid'}, {...credentials,password:'short'}, {...credentials,password:'x'.repeat(129)}])assert.equal(parsePublicDemoLogin(value),null);
});
