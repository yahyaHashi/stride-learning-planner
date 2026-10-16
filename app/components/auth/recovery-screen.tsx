'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Logo, Icon, PrimaryButton, ErrorMessage } from '@/components/learning/primitives';
import { useLearning } from '@/components/learning/provider';
import { emailSchema } from '@/lib/validation/onboarding';
import { resetPasswordSchema } from '@/lib/validation/recovery';
import { postJSON } from '@/lib/http-client';

export type RecoveryMode = 'forgot-password' | 'check-email' | 'reset-password' | 'password-updated';
export function RecoveryScreen({ mode, invalid = false, confirmation = false }: { mode: RecoveryMode; invalid?: boolean; confirmation?: boolean }) {
  const { preview, path } = useLearning();
  const router = useRouter();
  const [error, setError] = useState(''), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false);
  const [errorField, setErrorField] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false), [confirmVisible, setConfirmVisible] = useState(false);
  const [cooldown, setCooldown] = useState(mode === 'check-email' && !confirmation && !preview ? 60 : 0);
  useEffect(() => { if (!cooldown) return; const timer = setTimeout(() => setCooldown(seconds => seconds - 1), 1000); return () => clearTimeout(timer); }, [cooldown]);
  const forgot = mode === 'forgot-password', reset = mode === 'reset-password';
  const screen = forgot ? '48-forgot-password' : reset ? '50-reset-password' : mode === 'check-email' ? '49-check-email' : '51-password-updated';
  const heading = forgot ? 'Forgot your password?' : reset ? 'Set a new password' : mode === 'check-email' ? 'Check your email.' : 'Password updated.';
  const logo = <Logo href={path('/log-in')} className={mode === 'check-email' ? '' : 'recovery-source-logo'} />;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return; setError(''); setErrorField(''); setNotice('');
    const result = (forgot ? emailSchema : resetPasswordSchema).safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!result.success) {
      const issue = result.error.issues[0];
      const field = String(issue.path[0] ?? '');
      setError(issue.message); setErrorField(field);
      const input = event.currentTarget.elements.namedItem(field);
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }
    setBusy(true);
    try {
      if (preview) router.push(path(forgot ? '/check-email' : '/password-updated'));
      else { const response = await postJSON(`/api/auth/${forgot ? 'forgot-password' : 'reset-password'}`, result.data); router.push(response.next); router.refresh(); }
    } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); } finally { setBusy(false); }
  }
  async function resend() {
    if (busy || cooldown) return; setError(''); setNotice(''); setBusy(true);
    try {
      if (preview) setNotice('Preview only. No email was sent.');
      else { await postJSON('/api/auth/resend-recovery', {}); setNotice('If an account exists for that email, you’ll receive a reset link.'); }
      setCooldown(60);
    } catch (e) { setError(e instanceof Error ? e.message : 'Try another email to request a new link.'); } finally { setBusy(false); }
  }
  function passwordField(id: string, label: string, shown: boolean, toggle: () => void) {
    return <div className="field"><label htmlFor={id}>{label}</label><div className="password-field"><input id={id} name={id} type={shown ? 'text' : 'password'} autoComplete="new-password" minLength={8} maxLength={128} required aria-invalid={errorField === id || undefined} aria-describedby={error ? 'recovery-error' : 'recovery-help'} /><button type="button" onClick={toggle} aria-label={`${shown ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-pressed={shown}><Icon screen="50-reset-password" name={shown ? 'eye-off' : 'eye'} /></button></div></div>;
  }
  const content = <div className={`recovery-content recovery-${mode}`}>
    {forgot && <Link className="recovery-back text-link" href={path('/log-in')}><Icon screen="48-forgot-password" name="chevron-left" />Back to log in</Link>}
    {!forgot && <Image className="recovery-state" src={`/assets/screens/${screen}/ui/${reset ? 'key-state.svg' : mode === 'check-email' ? 'email-state.svg' : 'success-state.svg'}`} width={200} height={200} alt="" unoptimized loading="eager" />}
    <h1>{heading}</h1>
    <p className="recovery-subtitle">{forgot ? 'Enter the email you use for Stride.' : reset ? 'Choose a password for your Stride account.' : mode === 'check-email' ? confirmation ? 'Follow the confirmation link in your email to finish creating your account.' : <>If an account exists for that email, you’ll receive<br className="recovery-message-break" /> a password reset link.</> : 'You can now log in with your new password.'}</p>
    {invalid && reset ? <div className="recovery-invalid"><ErrorMessage>This reset link is invalid or expired. Request a new link to continue.</ErrorMessage><Link className="primary-button" href={path('/forgot-password')}>Request a new reset link</Link></div> : (forgot || reset) && <form className="recovery-form" onSubmit={submit} onChange={() => { if (error) { setError(''); setErrorField(''); } }} noValidate>
      {forgot ? <div className="field"><label htmlFor="recovery-email">Email address</label><input id="recovery-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} aria-describedby={error ? 'recovery-error' : undefined} /></div> : <>{passwordField('password', 'New password', passwordVisible, () => setPasswordVisible(value => !value))}{passwordField('confirmation', 'Confirm new password', confirmVisible, () => setConfirmVisible(value => !value))}<p className="field-help" id="recovery-help">Use at least 8 characters.</p></>}
      <div id="recovery-error" className="recovery-feedback"><ErrorMessage>{error}</ErrorMessage>{reset && /invalid|expired|request a new recovery link|request a new reset link/i.test(error) && <Link className="text-link" href={path('/forgot-password')}>Request a new reset link</Link>}</div><PrimaryButton disabled={busy}>{busy ? 'Please wait…' : forgot ? 'Send reset link' : 'Reset password'}</PrimaryButton>
    </form>}
    {mode === 'check-email' && <><p className="recovery-helper">Check your spam folder if needed.</p><ErrorMessage>{error}</ErrorMessage>{notice && <p className="recovery-notice" role="status">{notice}</p>}<Link className="primary-button" href={path('/log-in')}>Back to log in</Link><div className="recovery-links"><Link href={path(confirmation ? '/sign-up' : '/forgot-password')}>{confirmation ? 'Back to sign up' : 'Try another email'}</Link>{!confirmation && <button type="button" onClick={resend} disabled={busy || cooldown > 0}>{busy ? 'Requesting…' : cooldown ? `Resend in ${cooldown}s` : 'Resend link'}</button>}</div></>}
    {mode === 'password-updated' && <Link className="primary-button" href={path('/log-in')}>Back to log in</Link>}
    {reset && <Link className="recovery-login text-link" href={path('/log-in')}>Back to log in</Link>}
  </div>;
  return forgot ? <main className="recovery-layout recovery-split recovery-page-forgot-password"><section className="recovery-main">{logo}{content}{preview && <footer className="recovery-preview-tools"><p className="recovery-preview">Preview only. No email is sent or password changed.</p></footer>}</section><aside className="recovery-art" aria-label="Learning illustration"><Image src="/assets/screens/48-forgot-password/spark-mailbox.png" width={1536} height={1024} alt="Spark placing an envelope into a mailbox" unoptimized loading="eager" /></aside></main> : <main className={`recovery-layout recovery-centered recovery-page-${mode}`}><Image className="recovery-accent" src={`/assets/screens/${screen}/ui/top-peach-accent.svg`} width={1272} height={110} alt="" unoptimized loading="eager" />{logo}{content}{preview && <footer className="recovery-preview-tools">{mode === 'check-email' && <Link className="preview-reset-link" href={path('/reset-password')}>Preview reset form</Link>}<p className="recovery-preview">{mode === 'password-updated' ? 'The preview flow is complete. No password was changed.' : 'Preview only. No email is sent or password changed.'}</p></footer>}</main>;
}
