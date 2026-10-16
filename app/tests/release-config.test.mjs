import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectReleaseConfig } from '../scripts/release-check.mjs';

const valid = { APP_URL: 'https://stride.example.com', STRIDE_SUPPORT_EMAIL: 'support@example.com', NEXT_PUBLIC_SUPABASE_URL: 'https://project.supabase.co', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' };

test('release preflight requires a public HTTPS origin and approved contact', () => {
  assert.equal(inspectReleaseConfig(valid).issues.length, 0);
  for (const APP_URL of ['http://127.0.0.1:3000', 'https://localhost', 'https://127.0.0.1', 'https://[::1]', 'https://user:password@example.com', 'https://example.com/path', 'https://example.com?token=private']) {
    assert.ok(inspectReleaseConfig({ ...valid, APP_URL }).issues.length, APP_URL);
  }
  assert.ok(inspectReleaseConfig({ ...valid, STRIDE_SUPPORT_EMAIL: '' }).issues.length);
});

test('release preflight rejects private Supabase credentials in public variables', () => {
  assert.ok(inspectReleaseConfig({ ...valid, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_test' }).issues.some(issue => issue.includes('never a secret')));
});
