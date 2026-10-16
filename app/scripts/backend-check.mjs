import nextEnv from '@next/env';
const { loadEnvConfig } = nextEnv;
import { readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// This check is read-only. It never creates accounts, applies SQL or prints keys.
export function inspectBackendConfig(env) {
  const issues = [];
  const rawURL = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!rawURL) issues.push('NEXT_PUBLIC_SUPABASE_URL is missing.');
  if (!key) issues.push('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing.');
  let url;
  if (rawURL) {
    try {
      url = new URL(rawURL);
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || !['', '/'].includes(url.pathname)) throw new Error();
    } catch { issues.push('Use the Supabase project HTTP(S) origin, without credentials or a path.'); url = undefined; }
  }
  if (key) {
    let role;
    try { role = JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString()).role; } catch { /* A publishable key is not a JWT. */ }
    if (key.startsWith('sb_secret_') || role === 'service_role') issues.push('Use a publishable key here, never a secret or service-role key.');
    else if (!key.startsWith('sb_publishable_') && role !== 'anon') issues.push('Copy the publishable key (or legacy anon key) from your Supabase project.');
  }
  return { issues, origin: url?.origin, key };
}
export async function probeAuth(config, fetchImpl = fetch) {
  if (config.issues.length) return { ok:false, message:'Fill in app/.env.local before checking the hosted service.' };
  try {
    const response = await fetchImpl(`${config.origin}/auth/v1/settings`, {
      headers:{apikey:config.key}, signal:AbortSignal.timeout(8000), redirect:'error',
    });
    if (!response.ok) return {ok:false,message:`Supabase Auth returned HTTP ${response.status}. Check the project URL/key and that the project is running.`};
    const settings = await response.json();
    if (!settings || typeof settings.external !== 'object' || settings.external === null) return {ok:false,message:'The response did not match Supabase Auth settings. Check the project URL.'};
    return {ok:true,message:'Supabase Auth is reachable and accepted the API key.',confirmEmail:typeof settings.mailer_autoconfirm==='boolean'?!settings.mailer_autoconfirm:null};
  } catch { return {ok:false,message:'Supabase Auth could not be reached. Check the URL, project status and your connection.'}; }
}
async function main() {
  loadEnvConfig(process.cwd(), true);
  const migrations=(await readdir(new URL('../supabase/migrations/',import.meta.url))).filter(name=>name.endsWith('.sql'));
  console.log(`Stride backend check — ${migrations.length} local migrations available.`);
  const config=inspectBackendConfig(process.env);
  for(const issue of config.issues)console.log(`[NEEDS SETUP] ${issue}`);
  if(config.issues.length){console.log('Guide: docs/SUPABASE-INTEGRATION-SO.md (workspace root).');process.exitCode=1;return;}
  const auth=await probeAuth(config);
  console.log(`[${auth.ok?'OK':'FAILED'}] ${auth.message}`);
  if(auth.ok && auth.confirmEmail!==null)console.log(`Email confirmation: ${auth.confirmEmail?'required':'not required'}.`);
  console.log('This checks configuration and Auth connectivity only. Database migrations, real login, email delivery and RLS still need the two-account walkthrough.');
  if(!auth.ok)process.exitCode=1;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)await main();
