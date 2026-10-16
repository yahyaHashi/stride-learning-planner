import { createClient } from '@/lib/supabase/server';
import { hasSupabaseConfig, getSupabaseConfig } from '@/lib/supabase/config';
import { credentialsSchema, loginSchema, emailSchema } from '@/lib/validation/onboarding';
import { nextLearningPath } from '@/lib/learning/model';
import { jsonResponse, readMutation, RequestError, requestOrigin } from '@/lib/api';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { resetPasswordSchema } from '@/lib/validation/recovery';
import { recoveryUser } from '@/lib/auth/recovery-server';

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const nativeGoogle = action === 'google' && request.headers.get('content-type')?.split(';')[0] === 'application/x-www-form-urlencoded';
  let oauthStage = 'request';
  function googleFailure(diagnostic?: { stage: string; code: string; status?: number }) {
    if (diagnostic) console.warn('[oauth-start-failed]', diagnostic);
    const response = NextResponse.redirect(new URL('/log-in?authError=google-failed', requestOrigin(request)), 303);
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }
  try {
    const body = await readMutation(request, 8192, nativeGoogle ? 'form' : 'json');
    if (!['sign-up', 'log-in', 'google', 'linkedin', 'sign-out', 'forgot-password', 'resend-recovery', 'reset-password'].includes(action)) return jsonResponse({ error: 'Unknown action.' }, 404);
    const schema = action === 'sign-up' ? credentialsSchema : action === 'log-in' ? loginSchema : action === 'forgot-password' ? emailSchema : null;
    const parsed = schema?.safeParse(body);
    if (parsed && !parsed.success) return jsonResponse({ error: parsed.error.issues[0].message }, 400);
    const reset = action === 'reset-password' ? resetPasswordSchema.safeParse(body) : null;
    if (reset && !reset.success) return jsonResponse({ error: reset.error.issues[0].message }, 400);
    if (!hasSupabaseConfig() && nativeGoogle) return googleFailure({ stage: 'configuration', code: 'accounts_unavailable' });
    if (!hasSupabaseConfig()) return jsonResponse({ error: 'Accounts are not available yet. Please try again later.' }, 503);
    oauthStage = 'client';
    const supabase = await createClient();
    const origin = requestOrigin(request);
    const inviteNext = typeof body === 'object' && body !== null && 'next' in body && typeof body.next === 'string' && /^\/invite\/[0-9a-f-]{36}$/i.test(body.next) ? body.next : ''; 
    if (action === 'google' || action === 'linkedin') {
      const provider = action === 'google' ? 'google' : 'linkedin_oidc';
      const providerName = action === 'google' ? 'Google' : 'LinkedIn';
      const { url, key } = getSupabaseConfig();
      oauthStage = 'provider-settings';
      const settingsResponse = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key }, cache: 'no-store', signal: AbortSignal.timeout(5000) });
      const settings = settingsResponse.ok ? await settingsResponse.json() : null;
      if (!settings?.external?.[provider] && nativeGoogle) return googleFailure({ stage: oauthStage, code: settingsResponse.ok ? 'provider_disabled' : 'provider_settings_unavailable', status: settingsResponse.status });
      if (!settings?.external?.[provider]) return jsonResponse({ error: `${providerName} sign-in is unavailable. Please use email or try again later.` }, 503);
      const next = inviteNext ? `&next=${encodeURIComponent(inviteNext)}` : '';
      oauthStage = 'authorization-url';
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          scopes: 'openid profile email',
          // Let learners explicitly choose an account instead of reusing Google's current session.
          queryParams: action === 'google' ? { prompt: 'select_account' } : undefined,
          redirectTo: `${origin}/auth/callback?method=${action}${next}`,
          skipBrowserRedirect: true,
        },
      });
      if ((error || !data.url) && nativeGoogle) return googleFailure({ stage: oauthStage, code: 'authorization_unavailable', status: error?.status });
      if (error || !data.url) return jsonResponse({ error: `${providerName} sign-in is unavailable. Please use email or try again later.` }, 503);
      if (nativeGoogle) {
        const response = NextResponse.redirect(data.url, 303);
        response.headers.set('Cache-Control', 'private, no-store');
        return response;
      }
      return jsonResponse({ url: data.url });
    }
    if (action === 'sign-up') {
      const values = credentialsSchema.parse(body);
      const { data, error } = await supabase.auth.signUp({ ...values, options: { emailRedirectTo: `${origin}/auth/callback${inviteNext ? `?next=${encodeURIComponent(inviteNext)}` : ""}` } });
      if (error) return jsonResponse({ error: 'Your account could not be created. Please try again or log in.' }, error.status === 429 ? 429 : 400);
      return jsonResponse({ next: data.session ? inviteNext || '/onboarding/interests' : '/check-email?flow=confirmation' });
    }
    if (action === 'log-in') {
      const { data, error } = await supabase.auth.signInWithPassword(loginSchema.parse(body));
      if (error || !data.user) return jsonResponse({ error: 'Email or password is incorrect.' }, error?.status === 429 ? 429 : 401);
      const profile = await supabase.from('profiles').select('onboarding_step').eq('id', data.user.id).single();
      if (profile.error) return jsonResponse({ error: 'Your learning space could not be loaded. Please try again.' }, 503);
      return jsonResponse({ next: inviteNext || nextLearningPath(profile.data.onboarding_step) });
    }
    if (action === 'forgot-password' || action === 'resend-recovery') {
      const cookieStore = await cookies();
      let pending: { email?: string; sentAt?: number } = {};
      try { pending = JSON.parse(cookieStore.get('stride-recovery-request')?.value ?? '{}'); } catch { /* An absent or malformed cookie requires a new request. */ }
      const values = emailSchema.safeParse(action === 'forgot-password' ? body : { email: pending.email });
      if (!values.success) return jsonResponse({ error: 'Choose Try another email to request a new reset link.' }, 400);
      if (pending.email === values.data.email && typeof pending.sentAt === 'number' && Date.now() - pending.sentAt < 60000) return jsonResponse({ error: 'Please wait a minute before requesting another link.' }, 429);
      const { error } = await supabase.auth.resetPasswordForEmail(values.data.email, { redirectTo: `${origin}/auth/callback?method=recovery` });
      if (error) return jsonResponse({ error: error.status === 429 ? 'Please wait before requesting another reset link.' : 'A recovery email could not be requested. Please try again.' }, error.status === 429 ? 429 : 400);
      cookieStore.set('stride-recovery-request', JSON.stringify({ email: values.data.email, sentAt: Date.now() }), { httpOnly: true, sameSite: 'lax', secure: origin.startsWith('https:'), path: '/api/auth', maxAge: 600 });
      return jsonResponse({ next: '/check-email' });
    }
    if (action === 'reset-password') {
      if (!await recoveryUser(supabase)) return jsonResponse({ error: 'This reset session is invalid or expired. Request a new recovery link.' }, 401);
      const { password } = resetPasswordSchema.parse(body);
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return jsonResponse({ error: error.code === 'same_password' ? 'Choose a different password from your current password.' : error.code === 'weak_password' ? 'Choose a stronger password with at least 8 characters.' : 'Your password could not be updated. Please request a new recovery link.' }, 400);
      const { error: logoutError } = await supabase.auth.signOut();
      if (logoutError) return jsonResponse({ error: 'Your password was updated. Please log out, then log in with your new password.' }, 503);
      (await cookies()).set('stride-recovery-request', '', { httpOnly: true, sameSite: 'lax', secure: origin.startsWith('https:'), path: '/api/auth', maxAge: 0 });
      return jsonResponse({ next: '/password-updated' });
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return jsonResponse({ error: 'Sign in to continue.' }, 401);
    const { error } = await supabase.auth.signOut();
    if (error) return jsonResponse({ error: 'You could not be signed out. Please try again.' }, 503);
    return jsonResponse({ next: '/log-in' });
  } catch (error) {
    if (nativeGoogle && !(error instanceof RequestError)) return googleFailure({ stage: oauthStage, code: error instanceof Error && error.name === 'TimeoutError' ? 'timeout' : 'unexpected_failure' });
    return jsonResponse({ error: error instanceof RequestError ? error.message : 'This request could not be completed. Please try again.' }, error instanceof RequestError ? error.status : 503);
  }
}
