import nextEnv from '@next/env';
import { pathToFileURL } from 'node:url';
import { inspectBackendConfig, probeAuth } from './backend-check.mjs';

// Read-only preflight. Never logs credentials, creates users, or writes account data.
export function inspectReleaseConfig(env) {
  const backend = inspectBackendConfig(env);
  const issues = [...backend.issues];
  let origin;
  try {
    const url = new URL(env.APP_URL ?? '');
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/' || /^(localhost|127\.|\[::1\])/.test(url.hostname)) throw new Error();
    origin = url.origin;
  } catch { issues.push('APP_URL must be the public HTTPS origin, without a path or credentials.'); }
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(env.STRIDE_SUPPORT_EMAIL ?? '')) issues.push('STRIDE_SUPPORT_EMAIL needs an owner-approved public contact.');
  return { issues, origin, backend };
}

async function main() {
  nextEnv.loadEnvConfig(process.cwd(), false);
  const config = inspectReleaseConfig(process.env);
  console.log('Stride release preflight (read-only)');
  for (const issue of config.issues) console.log(`[NEEDS SETUP] ${issue}`);
  if (config.issues.length) { process.exitCode = 1; return; }
  const auth = await probeAuth(config.backend);
  console.log(`[${auth.ok ? 'OK' : 'FAILED'}] ${auth.message}`);
  if (!auth.ok) process.exitCode = 1;
  console.log(`Target: ${config.origin}`);
  console.log('Supabase Site URL must match this target. Allow these callbacks:');
  for (const suffix of ['', '?method=google', '?method=recovery']) console.log(`  ${config.origin}/auth/callback${suffix}`);
  console.log('For invitation returns, also allow the method=google&next= and next= variants, scoped to this origin. See docs/DEPLOYMENT.md.');
  console.log('This checks configuration and Auth reachability only. It does NOT verify deployment, hosted redirect settings, Google audience, database permissions, email delivery or legal approval.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
