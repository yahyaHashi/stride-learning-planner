import { createServer } from 'node:http';
import { createHmac, randomUUID } from 'node:crypto';

const users = new Map(), codes = new Map(), mail = new Map(), sessions = new Map();
const secret = 'isolated-recovery-fixture-not-a-production-key';
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
function issue(user, method = 'recovery', age = 0) {
  const now = Math.floor(Date.now() / 1000), session = randomUUID();
  const content = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: user.id, aud: 'authenticated', role: 'authenticated', iss: 'http://127.0.0.1:54329/auth/v1', session_id: session, iat: now, exp: now + 3600, amr: [{ method, timestamp: now - age }] })}`;
  const token = `${content}.${createHmac('sha256', secret).update(content).digest('base64url')}`;
  sessions.set(token, user);
  return { access_token: token, refresh_token: randomUUID(), expires_in: 3600, expires_at: now + 3600, token_type: 'bearer', user: publicUser(user) };
}
function publicUser(user) { return { id: user.id, email: user.email, aud: 'authenticated', role: 'authenticated', app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: {}, identities: [], created_at: new Date().toISOString() }; }
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1:54329');
  const send = (data, status = 200) => { response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-supabase-api-version': '2024-01-01' }); response.end(JSON.stringify(data)); };
  let body = '';
  for await (const part of request) body += part;
  let values = {};
  try { values = body ? JSON.parse(body) : {}; } catch { return send({}, 400); }
  if (url.pathname === '/health') return send({ ok: true });
  if (url.pathname === '/auth/v1/settings') return send({ external: { google: true, linkedin_oidc: true } });
  if (url.pathname === '/__mail') return send(mail.get(url.searchParams.get('email')) ?? {});
  if (url.pathname === '/auth/v1/recover') {
    if (values.email.startsWith('limited-')) return send({ code: 'over_email_send_rate_limit', msg: 'Too many requests' }, 429);
    if (values.email.startsWith('unknown-')) return send({});
    const user = { id: randomUUID(), email: values.email, password: 'old-fixture-password' };
    users.set(user.email, user);
    const code = randomUUID();
    codes.set(code, user);
    mail.set(user.email, { callback: `${url.searchParams.get('redirect_to')}&code=${code}` });
    return send({});
  }
  if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'pkce') {
    const user = codes.get(values.auth_code);
    if (!user || !values.code_verifier) return send({ code: 'flow_state_not_found', msg: 'Expired or consumed code' }, 400);
    codes.delete(values.auth_code);
    return send(issue(user, user.email.startsWith('oauth-') ? 'oauth' : 'recovery', user.email.startsWith('stale-') ? 901 : 0));
  }
  if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
    const user = users.get(values.email);
    if (!user || user.password !== values.password) return send({ code: 'invalid_credentials', msg: 'Incorrect credentials' }, 400);
    return send(issue(user, 'password'));
  }
  const token = request.headers.authorization?.replace('Bearer ', '');
  const user = sessions.get(token);
  if (url.pathname === '/auth/v1/user') {
    if (!user) return send({ code: 'session_not_found', msg: 'Invalid session' }, 401);
    if (request.method === 'PUT') {
      if (user.password === values.password) return send({ code: 'same_password', msg: 'Choose another password' }, 422);
      user.password = values.password;
    }
    return send(publicUser(user));
  }
  if (url.pathname === '/auth/v1/logout') {
    if (user) for (const [key, account] of sessions) if (account.id === user.id) sessions.delete(key);
    response.writeHead(204); return response.end();
  }
  if (url.pathname === '/rest/v1/profiles' && user) return send({ onboarding_step: 4 });
  return send({ error: 'Unknown fixture request' }, 404);
});
server.listen(54329, '127.0.0.1');
