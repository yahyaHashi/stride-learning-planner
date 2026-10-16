import test from 'node:test';
import assert from 'node:assert/strict';
import { safeRedirectPath } from '../lib/auth/redirect.ts';
import { profileSchema } from '../lib/validation/profile.ts';
import { resetPasswordSchema } from '../lib/validation/recovery.ts';
import { authErrorMessage } from '../lib/auth/errors.ts';
import { nextLearningPath } from '../lib/learning/model.ts';
import { hasRecentRecovery, recoveryWindowSeconds } from '../lib/auth/recovery.ts';

test('password reset requires recent verified recovery for the same user and session', () => {
  const now = 1800000000000;
  const claims = { sub: 'learner', role: 'authenticated', session_id: 'session', amr: [{ method: 'recovery', timestamp: now / 1000 - 30 }] };
  assert.equal(hasRecentRecovery(claims, 'learner', now), true);
  for (const rejected of [
    undefined, { ...claims, sub: 'someone-else' }, { ...claims, session_id: '' },
    { ...claims, role: 'anon' }, { ...claims, amr: [{ method: 'oauth', timestamp: now / 1000 }] },
    { ...claims, amr: [{ method: 'password', timestamp: now / 1000 }] },
    { ...claims, amr: [{ method: 'recovery', timestamp: now / 1000 - recoveryWindowSeconds }] },
    { ...claims, amr: [{ method: 'recovery', timestamp: now / 1000 + 1 }] },
    { ...claims, amr: [], user_metadata: { amr: claims.amr } },
  ]) assert.equal(hasRecentRecovery(rejected, 'learner', now), false);
});

test('sign-in resumes onboarding for new/incomplete profiles and opens completed profiles', () => {
  assert.equal(nextLearningPath(0), '/onboarding/interests');
  assert.equal(nextLearningPath(1), '/onboarding/goal');
  assert.equal(nextLearningPath(2), '/onboarding/study-time');
  assert.equal(nextLearningPath(3), '/onboarding/first-course');
  assert.equal(nextLearningPath(4), '/dashboard');
});

test('auth screens only display approved callback errors', () => {
  assert.match(authErrorMessage('linkedin-cancelled'), /cancelled/);
  for (const code of [null, undefined, ['linkedin-cancelled'], 'toString', '__proto__', '<script>alert(1)</script>']) {
    assert.equal(authErrorMessage(code), '');
  }
});

test('auth redirects reject external and encoded destinations', () => {
  for (const value of ['https://example.org', '//example.org', '/\\example.org', '/%2fexample.org', '/%5cexample.org', '/\nexample.org']) {
    assert.equal(safeRedirectPath(value), '/');
  }
  assert.equal(safeRedirectPath('/planner?week=next'), '/planner?week=next');
});
test('profile validation prevents caller-supplied ownership and invalid zones', () => {
  assert.equal(profileSchema.safeParse({ id: 'someone-else', display_name: 'Name' }).success, false);
  assert.equal(profileSchema.safeParse({ timezone: 'Not/AZone' }).success, false);
  assert.equal(profileSchema.safeParse({ weekly_goal_minutes: -1 }).success, false);
  assert.equal(profileSchema.safeParse({}).success, false);
  assert.equal(profileSchema.safeParse({ display_name: 'Learner', timezone: 'Africa/Mogadishu' }).success, true);
});


test('reset validates matching passwords and rejects unknown fields', () => {
  assert.equal(resetPasswordSchema.safeParse({ password: 'preview-pass', confirmation: 'preview-pass' }).success, true);
  for (const values of [
    { password: 'short', confirmation: 'short' },
    { password: 'preview-pass', confirmation: 'different-pass' },
    { password: 'preview-pass', confirmation: 'preview-pass', user_id: 'another-account' },
  ]) assert.equal(resetPasswordSchema.safeParse(values).success, false);
});
