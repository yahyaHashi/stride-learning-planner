'use client';
import { useState, useRef, useEffect, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { SplitLayout, Icon, PrimaryButton, ErrorMessage } from '@/components/learning/primitives';
import { useLearning } from '@/components/learning/provider';
import { credentialsSchema, loginSchema, emailSchema } from '@/lib/validation/onboarding';
import { postJSON } from '@/lib/http-client';
import { nextLearningPath } from '@/lib/learning/model';
import { RecoveryScreen } from './recovery-screen';
import { minimumAge } from '@/lib/legal-policy';

type Mode = 'sign-up' | 'log-in' | 'forgot-password' | 'reset-password' | 'check-email' | 'password-updated';
export function AuthScreen({ mode, initialError = '', invalid = false, confirmation = false, returnTo }: { returnTo?: string; mode: Mode; initialError?: string; invalid?: boolean; confirmation?: boolean }) {
  if (mode !== 'sign-up' && mode !== 'log-in') return <RecoveryScreen mode={mode} invalid={invalid} confirmation={confirmation} />;
  return <CredentialsScreen mode={mode} initialError={initialError} returnTo={returnTo} />;
}
function CredentialsScreen({ mode, initialError, returnTo }: { mode: Mode; initialError: string; returnTo?: string }) {
  const { preview, path, beginPreview, data } = useLearning();
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const googlePending = useRef(false);
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) { googlePending.current = false; setGoogleBusy(false); }
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);
  const signup = mode === 'sign-up', login = mode === 'log-in';
  const emailOnly = mode === 'forgot-password';
  const info = mode === 'check-email' || mode === 'password-updated';
  const heading = signup ? 'Start your learning journey.' : login ? 'Welcome back.' : mode === 'forgot-password' ? 'Forgot your password?' : mode === 'reset-password' ? 'Create a new password.' : mode === 'check-email' ? 'Check your email.' : 'You’re ready to return.';
  function continueWithGoogle(event: FormEvent<HTMLFormElement>) {
    if (busy || googlePending.current) { event.preventDefault(); return; }
    setError('');
    if (preview) {
      event.preventDefault();
      setError('Google needs connected accounts. Use test details here.');
      return;
    }
    googlePending.current = true;
    setGoogleBusy(true);
    // The browser submits only this OAuth form, even before React hydrates.
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || googleBusy) return;
    setError('');
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const result = (emailOnly ? emailSchema : login ? loginSchema : mode === 'reset-password' ? credentialsSchema.pick({ password: true }) : credentialsSchema).safeParse(values);
    if (!result.success) { setError(result.error.issues[0].message); return; }
    setBusy(true);
    try {
      if (preview) {
        if (signup) beginPreview();
        const next = signup ? '/onboarding/interests' : login ? nextLearningPath(data.profile.onboarding_step) : emailOnly ? '/check-email' : '/password-updated';
        router.push(path(next));
      } else {
        const action = signup ? 'sign-up' : login ? 'log-in' : emailOnly ? 'forgot-password' : 'reset-password';
        const response = await postJSON(`/api/auth/${action}`, returnTo && signup ? { ...result.data, next:returnTo } : result.data);
        router.push(login && returnTo ? returnTo : response.next); router.refresh();
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); } finally { setBusy(false); }
  }
  return <SplitLayout homeRoute={path('/sign-up')} kind="auth" screen={signup ? '01-sign-up' : '02-log-in'} illustration={signup ? 'spark-reading' : 'spark-waving'} caption={signup ? <>Your learning story<br />starts here.</> : <>Your next discovery<br />awaits.</>}>
    <div className={`auth-content ${signup ? 'auth-signup' : 'auth-login'}`}>
      <h1>{heading}</h1><p className="auth-subtitle">{signup ? 'Create your Stride account.' : login ? 'Let’s pick up where you left off.' : emailOnly ? 'We’ll send you a link to reset it.' : mode === 'reset-password' ? 'Choose a password with at least 8 characters.' : mode === 'check-email' ? 'Follow the link in your email to continue.' : 'Your password has been updated.'}</p>
      {info ? <div className="auth-info">{preview && <p>This preview does not send email or change account passwords.</p>}<Link className="primary-button" href={path('/log-in')}>Back to log in</Link></div> : <div className="auth-entry">
        {(signup || login) && <div className="auth-social"><form action="/api/auth/google" method="post" onSubmit={continueWithGoogle}><input type="hidden" name="next" value={returnTo ?? ''} /><button className="google-button" type="submit" disabled={busy || googleBusy} aria-describedby={error ? 'auth-error' : undefined}><Image src="/assets/shared/google.svg" alt="" width={20} height={20} unoptimized />{googleBusy ? 'Opening Google…' : 'Continue with Google'}</button></form><div className="auth-divider"><span>or use email</span></div></div>}
        <form onSubmit={submit} noValidate className="auth-form">
        {(signup || login || emailOnly) && <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" disabled={googleBusy} type="email" autoComplete="email" placeholder="you@example.com" required aria-describedby={error ? 'auth-error' : undefined} /></div>}
        {!emailOnly && <div className="field"><label htmlFor="password">{mode === 'reset-password' ? 'New password' : 'Password'}</label><div className="password-field"><input id="password" name="password" disabled={googleBusy} type={visible ? 'text' : 'password'} autoComplete={login ? 'current-password' : 'new-password'} placeholder={signup ? 'Create a password' : 'Enter your password'} required minLength={login ? 1 : 8} maxLength={128} aria-describedby={error ? 'auth-error' : signup ? 'password-help' : undefined} /><button type="button" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} onClick={() => setVisible(!visible)}><Icon screen="01-sign-up" name={visible ? 'eye-off' : 'eye'} /></button></div>{signup && <p id="password-help" className="field-help">Use at least 8 characters.</p>}</div>}
        {login && <Link className="forgot-link text-link" href={path('/forgot-password')}>Forgot password?</Link>}
        <div id="auth-error"><ErrorMessage>{error}</ErrorMessage></div>
        <PrimaryButton type="submit" disabled={busy || googleBusy}>{busy ? 'Please wait…' : signup ? 'Create account' : login ? 'Log in' : emailOnly ? 'Send reset link' : 'Update password'}</PrimaryButton>
      </form></div>}
      {signup && <p className="agreement">{minimumAge}+ only. By joining, you accept our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>}
      {login && <p className="agreement"><Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy Policy</Link></p>}
      {(signup || login) && <div className="auth-alternate">{signup ? 'Already have an account?' : 'New to Stride?'} <Link href={path(`${signup ? '/log-in' : '/sign-up'}${returnTo ? `?next=${encodeURIComponent(returnTo)}` : ''}`)}>{signup ? 'Log in' : 'Create an account'}</Link></div>}
      {emailOnly && <Link className="back-link" href={path('/log-in')}>← Back to log in</Link>}
      {preview && <p className="preview-auth-note">Use test details. No account is created or email sent.</p>}
    </div>
  </SplitLayout>;
}
