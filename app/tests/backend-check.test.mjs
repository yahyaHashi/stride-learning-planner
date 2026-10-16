import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectBackendConfig, probeAuth } from '../scripts/backend-check.mjs';
const env={NEXT_PUBLIC_SUPABASE_URL:'https://example.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_example'};
test('missing config is actionable and never sends a request',async()=>{const config=inspectBackendConfig({});assert.equal(config.issues.length,2);await probeAuth(config,()=>{throw new Error('must not call');});});
test('rejects secret keys and credential-bearing or non-origin URLs',()=>{
 const jwt='x.'+Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')+'.x';
 for(const key of ['sb_secret_example',jwt])assert.equal(inspectBackendConfig({...env,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key}).issues.length,1);
 for(const url of ['file:///tmp/test','https://user:password@example.com','https://example.com/path','https://example.com?key=secret'])assert.equal(inspectBackendConfig({...env,NEXT_PUBLIC_SUPABASE_URL:url}).issues.length,1);
});
test('Auth check accepts only a valid settings response and does not claim database readiness',async()=>{
 const config=inspectBackendConfig(env);
 const result=await probeAuth(config,async(url,options)=>{assert.equal(url,'https://example.supabase.co/auth/v1/settings');assert.equal(options.headers.apikey,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);assert.equal(options.redirect,'error');return Response.json({external:{email:true},mailer_autoconfirm:false});});
 assert.equal(result.ok,true);assert.equal(result.confirmEmail,true);
 assert.equal((await probeAuth(config,async()=>Response.json({status:'ok'}))).ok,false);
 const error=await probeAuth(config,async()=>new Response('sensitive diagnostic',{status:401}));assert.equal(error.ok,false);assert.match(error.message,/HTTP 401/);assert.ok(!error.message.includes('sensitive'));
 assert.equal((await probeAuth(config,async()=>{throw new Error(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);})).ok,false);
});
