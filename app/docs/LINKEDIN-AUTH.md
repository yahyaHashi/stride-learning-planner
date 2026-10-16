# LinkedIn account sign-in

Both Log in and Sign up offer **Continue with LinkedIn**. They use the same Supabase `linkedin_oidc` flow: Supabase creates an account on the first successful authorization and signs in an existing identity on subsequent visits. The existing database trigger creates the learner profile. The callback verifies the user, reads their private onboarding progress, and resumes setup or Dashboard. No extra Stride password is required for LinkedIn sign-in.

## Activate the hosted provider

### Current Stride setup — 13 October 2026

The app code already uses `linkedin_oidc`, scopes `openid profile email`, a server-issued PKCE flow and the existing callback. Hosted Auth settings currently report `linkedin_oidc: false`. The user has no LinkedIn Page or developer app yet; the signed-in Developer Portal also shows no apps. Setup has not been activated.

Use these exact URLs for Stride Development:

- LinkedIn authorized redirect: `https://ptotwaxizoqsnoayffoj.supabase.co/auth/v1/callback`
- Stride app redirect allowlist: `http://127.0.0.1:3000/auth/callback?method=linkedin` and `http://localhost:3000/auth/callback?method=linkedin`
- Supabase provider: **LinkedIn (OIDC)**, not the retired LinkedIn provider.

Create the Stride LinkedIn Page first, then associate the developer app with that Page and obtain OpenID Connect product access. LinkedIn’s app form has an API Terms of Use checkbox and states that the Page association cannot be changed after saving; have the user review the Page and agreement at creation. Enter the Client Secret privately in Supabase, never in chat, a source file or a public environment variable. Provider credentials and real authorization remain to be completed.

[Current Supabase guide](https://supabase.com/docs/guides/auth/social-login/auth-linkedin), [LinkedIn Page association requirements](https://www.linkedin.com/help/linkedin/answer/a548360/).

1. Connect the Supabase project using the URL and publishable key in `app/.env.local` and apply the migrations described in the app README.
2. Create an application in the [LinkedIn Developer Portal](https://www.linkedin.com/developers/apps). Supply the LinkedIn Page and logo, then request the **Sign In with LinkedIn using OpenID Connect** product under Products. Ensure `openid`, `profile` and `email` are available under Auth.
3. In Supabase → Authentication → Sign In / Providers → **LinkedIn (OIDC)**, copy the provider callback URL (`https://<project-ref>.supabase.co/auth/v1/callback`). Add it to LinkedIn → Auth → Authorized redirect URLs. This is the LinkedIn-to-Supabase callback; it is different from the app callback below.
4. Enable LinkedIn (OIDC) in Supabase and enter the LinkedIn Client ID and Client Secret there. Keep the secret in the Supabase provider configuration; never put it in browser code or `NEXT_PUBLIC_*` variables.
5. In Supabase → Authentication → URL Configuration, set the app Site URL and allow the app callback **including the query parameter**: `http://127.0.0.1:3000/auth/callback?method=linkedin`. Add `http://localhost:3000/auth/callback?method=linkedin` if using localhost, plus `https://YOUR-DOMAIN/auth/callback?method=linkedin` for production. Preserve the existing email confirmation/recovery callback entries.

The server starts OAuth through a same-origin POST, writes the PKCE verifier cookie, and returns Supabase's authorization URL. After LinkedIn authorization, the browser returns through Supabase to the app callback, which exchanges the code for a cookie-based session. Cancellation and failed callbacks return a fixed, friendly error on Log in; raw provider errors are not displayed. Duplicate form submissions are blocked during the handoff.

The development preview displays the button but explains that connected accounts are required; it does not simulate a LinkedIn user or create a preview account. With no Supabase configuration, the real button shows the existing account-unavailable message.

## Live acceptance checks

- Authorize a new LinkedIn account: it should reach Interests with an empty learner profile and zero study activity.
- Complete setup, sign out, then use LinkedIn again: the same account should reopen Dashboard with its saved records.
- Leave setup incomplete, sign out, and return: it should resume the saved step.
- Cancel LinkedIn consent: Log in should show the cancellation message and allow another attempt or email login.
- Test expired/reused authorization codes and a disabled provider: show a recoverable error without an external app redirect or exposed provider details.
- Exercise the exact production URL over HTTPS and verify the session survives a refresh. Check Supabase Auth identity linking for existing email users before claiming those accounts merge; the app does not perform custom email-based linking.

Live consent, provider approval, account creation, identity linking and persistent hosted sessions remain unverified until both projects are configured. Browser tests currently cover the visible controls, pending state, same-origin rejection, missing configuration, preview behavior and cancellation/failure callbacks. The OAuth handoff browser test stubs the authorization response and does not represent a live LinkedIn authorization.

Local verification on 2026-10-09: TypeScript, ESLint, production build and 26 Node/PostgreSQL tests passed. The learning-flow and LinkedIn browser suites passed 16 checks, with two duplicate mobile matrix cases intentionally skipped. Auth layouts also fit at seven viewport sizes from 1536×1024 to 320×568, including the preview error state. An isolated production build using local Auth/DB stubs verified the real app routes and Supabase SDK: provider/scopes/callback parameters, PKCE challenge matching its verifier cookie, code exchange, authenticated profile lookup, session cookies, new/incomplete/complete setup routing, external redirect rejection and invalid-code recovery. That check did not authorize a live LinkedIn user or contact a hosted Supabase project.

Primary references: [Supabase LinkedIn guide](https://supabase.com/docs/guides/auth/social-login/auth-linkedin), [LinkedIn OpenID Connect documentation](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2).
