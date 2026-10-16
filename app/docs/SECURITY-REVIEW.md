# Stride security review — 16 October 2026

## Scope and result

Reviewed the current application source, anonymous API behavior, Supabase schema/policies/function permissions, private Storage buckets, public bundle/source credential patterns and dependency advisories. This is an implementation review with targeted checks, not an independent penetration test or a guarantee that every attack path has been eliminated.

No production learner records, passwords, memberships, XP or provider credentials were created or changed during this review. The hosted migration changes function placement/permissions and enables RLS on internal rule constants only.

## Fixes

### Privileged database entry points

Eleven authenticated `SECURITY DEFINER` functions were exposed in `public`. Their reviewed implementations already checked account ownership, membership, invite validity or authenticated identity. They were not treated as proof of an existing cross-account exploit.

Migration `20261016150526_security_function_boundaries.sql` moves those implementations to the non-exposed `private` schema, preserving their bodies, OIDs, empty search paths and ownership checks. Public RPC signatures remain compatible and are now `SECURITY INVOKER` wrappers with explicit grants to `authenticated`. `PUBLIC`/`anon` execute grants are revoked. Internal `ranking_rules` now has RLS enabled with no client grants/policies, deliberately denying client access.

Hosted verification:

- 23/23 public application tables have RLS enabled.
- No public `SECURITY DEFINER` functions remain.
- Anonymous application table grants and anonymous public RPC grants: zero.
- All eleven private implementations retain their reviewed definer boundary.
- Anonymous profile/RPC requests return 401/42501; requesting the private API schema returns 406/PGRST106.
- Both Storage buckets are private. Avatars permit JPEG/PNG/WebP up to 5 MB; group resources use restricted types up to 20 MB. Ownership/membership policies were reviewed; signed file links expire after 60 seconds.

Reference: [Supabase function security and privileges](https://supabase.com/docs/guides/database/functions#security-definer-vs-invoker), [advisor guidance](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable).

### Dependency updates

Applied compatible dependency updates through the lockfile, without `--force` or framework downgrades. The four initial production audit findings are resolved:

| Dependency | Previous | Patched version installed |
| --- | --- | --- |
| sharp | 0.35.4 | 0.35.5 |
| baseline-browser-mapping | 2.10.30 | 2.11.29 |
| fast-uri | 3.1.7 | 3.1.8 |
| source-map-js | 1.2.1 | 1.2.2 |

`npm audit --omit=dev --json` returned **0 known vulnerabilities** at the review time. This result can change as advisories are published.

### HTTP and session boundaries

Added global `nosniff`, frame denial, `Referrer-Policy: no-referrer`, and restricted camera/microphone/geolocation/payment/USB permissions. The baseline CSP restricts base URLs, objects and framing. It intentionally does not claim a nonce-based script policy; existing Next runtime, inline style/assets, file handling and external OAuth navigation remain compatible. Removed `X-Powered-By`.

Authenticated responses retain private/no-store caching. Same-origin mutation checks, bounded bodies, strict payload validation, verified server identities, owner predicates, recovery AMR validation and production Secure cookie options were reviewed. User-editable metadata is not used for access authorization. Five sensitive signed-out GET APIs returned 401 with no-store caching. Google native POST still uses PKCE and rejects foreign origins/external return destinations in the focused browser checks.

The source/public/static pattern scan examined 1,068 files and found no secret-key, private-key or service-role JWT matches. This is a bounded pattern scan, not proof that all possible forms of secrets or history are absent. Git history/backup remains its own next job.

## Remaining findings and limits

1. **Pro-only Auth setting:** Supabase reports leaked-password protection disabled. [Supabase documents it as Pro and above](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). The owner's Free plan was retained; no plan upgrade or paid service was enabled.
2. **Development tool advisory:** the full audit still reports five high-severity package entries from one unpatched [`braces` advisory](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm), through `micromatch` → `fast-glob` → Next's ESLint plugin/config. The advisory lists no patched version. These entries are excluded from the production dependency audit, not silently treated as fixed. The suggested forced ESLint downgrade was not applied. Avoid feeding attacker-supplied glob patterns into build/lint tools and reassess when upstream publishes a fix.
3. **Intentional advisor info:** `private.ranking_rules` has RLS with no policies. It has zero client grants and an unexposed schema; default denial is intended. No policy was added merely to silence this informational finding.
4. Public SMTP delivery, genuinely new hosted Google signup, production/development separation, real-device and two-device acceptance remain in the broader launch checklist. Existing owned-account recovery was confirmed by the owner; this review did not perform a new real-account consent or password change.

## Verification

- 91 Node/PostgreSQL tests passed, including two new privilege/identity boundary checks and existing cross-account course/session, group, Storage and ranking scenarios.
- TypeScript and targeted ESLint passed. An existing test variable named `module` was renamed to satisfy Next's lint rule.
- Eight focused Google/recovery browser checks passed in the final serial run. An initial concurrent run had seven passes and one loading-state timing failure; the final serial invocation passed all eight without application behavior changes.
- Desktop 1280×720 and Chromium phone emulation 390×844 rendered login, exercised password visibility, and had no horizontal overflow, runtime errors or console warnings. Browser plugin unavailable; Playwright was used. Physical Safari/Android and authenticated production user journeys were not repeated.
- Supabase post-migration metadata, RLS/grants and anonymous REST checks confirmed the hosted boundaries above. No hosted user row was selected for review.

Temporary logs: `/tmp/stride-security-final-unit-db.log`, `/tmp/stride-security-browser-final.log`, `/tmp/stride-security-prod-after.json`, `/tmp/stride-security-all-after.json`. Screenshots: `/tmp/stride-security-login-1280.png`, `/tmp/stride-security-login-390.png`.


## Deployment and production checks

Published 16 October 2026 as `dpl_4R3v8awzHsV3Mhbc71Pefztw2zLE` (**READY**), immutable `https://stride-izug2tfrq-yahyahashis-projects.vercel.app`, stable `https://stride-chi-plum.vercel.app`. Both local and Vercel production builds passed.

Live health and login returned 200. All five private APIs returned 401 with private/no-store; dashboard redirected to login; preview/foundation returned 404. The new security headers are present and X-Powered-By is absent. Foreign-origin Google POST returned 403. Same-origin native POST returned 303 with Secure PKCE cookies, the production callback and account selector; the supplied external return destination was rejected. No provider consent was followed or real account state changed. Desktop login screenshot inspected.

Evidence: `/tmp/stride-security-live.json`, `/tmp/stride-security-inspect.log`, `/tmp/stride-security-build.log`, `/tmp/stride-security-deploy.log`. Git backup remains the next separate job.
