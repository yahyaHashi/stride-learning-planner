# Google login for Stride

## Current state

The signup and login screens use **Continue with Google**. The server starts Supabase OAuth with PKCE cookies; the callback exchanges the code, loads the learner profile, and continues onboarding or opens the dashboard. Google cancellation returns to a usable login form. Preview mode never creates an account.

Google Cloud project **Stride** was created and selected on 13 October 2026, project ID `beaming-edition-511519-d1`. Google Auth configuration was saved with Stride branding, the correct support/contact email, and an External testing audience. The user approved the User Data Policy and its acceptance was saved. The Web application client form is prepared as **Stride Development Web** with both local origins and the Supabase callback below. The user created **Stride Development Web** and reported completion of the credential step; the Google Clients list confirmed the Web application exists. The intended Google account was added to Audience → Test users and the saved list confirmed one test user. The four Google callback allowlist entries below were saved in Supabase; the UI confirmed six total entries including the original two email callbacks. The user saved the Google credentials. Hosted Auth settings and the provider dashboard both confirmed Google ENABLED. The app initiation endpoint returned HTTP 200 with provider google, the correct local callback and a PKCE challenge. The Supabase authorization endpoint also returned HTTP 302 to accounts.google.com with the registered Supabase callback and login-only email/profile/openid scopes. The user completed Google consent. The actual Firefox session returned to `/dashboard` and displayed the existing Coursera course. A read-only hosted query confirmed exactly one account for the intended email, a linked Google identity, and ownership of the original course. The API checks the live provider settings before redirecting, so a disabled provider leaves the user on the form with an email login option.

## Google Cloud setup

Create a project named **Stride** using `yahyeabdihashi189@gmail.com`. In Google Auth Platform configure Branding (app name Stride, support and developer contact email), Audience (External), and Data Access. Only request `openid`, `userinfo.email`, and `userinfo.profile`. While testing, add the intended test accounts if Google requires them.

Create a **Web application** OAuth client.

Authorized JavaScript origins:

- `http://127.0.0.1:3000`
- `http://localhost:3000`

Authorized redirect URI:

- `https://ptotwaxizoqsnoayffoj.supabase.co/auth/v1/callback`

The user must create and enter credentials in the browser. Store the Client ID and Client Secret in Supabase Authentication → Sign In / Providers → Google. Never put the Client Secret in browser code, a NEXT_PUBLIC variable, Git, or this document.

## Supabase redirects

Under Authentication → URL Configuration, allow the exact application callbacks:

- `http://127.0.0.1:3000/auth/callback?method=google`
- `http://localhost:3000/auth/callback?method=google`

For invitation callbacks, allow the local callback query pattern `http://127.0.0.1:3000/auth/callback?method=google&next=**` (and localhost equivalent). Replace these development URLs with the real HTTPS application URL when deploying; remove local entries from a production-only project.

## Verification

1. Enable Google in Supabase after saving the credentials.
2. Open `/log-in`, select Continue with Google and complete the Google consent screen yourself.
3. Check that the correct learner profile opens. A new account should enter onboarding; an existing completed profile should open the dashboard.
4. Log out and repeat login. Check cancellation returns to the form.
5. Test a study-group invitation after Google login, keeping the invitation destination.

Source: https://supabase.com/docs/guides/auth/social-login/auth-google

## Local QA (13 October 2026)

TypeScript and targeted ESLint passed. Four auth interaction/security Playwright checks passed. The viewport matrix passed on an isolated rerun; its first concurrent run reported a Next development router initialization error. The 1280×720 login screenshot was visually inspected. Before activation the live disabled Google provider returned a friendly HTTP 503. After activation the live initiation endpoint returned HTTP 200 and a PKCE OAuth URL. Real Google sign-in completed successfully and returned to the existing dashboard; hosted verification confirmed the Google identity linked to the existing account and retained the original course.

## First-click login improvement (14 October 2026)

Google now uses its own native POST form, separate from the email/password form. The browser can initiate OAuth before React hydration; no email or password is sent with a Google request. The endpoint supports both the existing JSON API and a bounded, same-origin URL-encoded submission. Native submissions receive a private/no-store HTTP 303 response with the PKCE cookie set before navigation. Provider failures return to a usable login form with a fixed error message.

The hydrated form displays Opening Google, blocks duplicate submissions, and disables the email/password inputs while navigation starts. Returning through the browser back/forward cache restores its controls. Browser-managed autofill on the email login remains available; Stride does not fill those credentials itself.

QA: TypeScript, targeted ESLint and four auth unit checks passed. Seven Google E2E checks passed across the focused run and corrected navigation-aware handoff rerun, including first-click submission with JavaScript disabled and prefilled credentials, actual native 303/PKCE response, external-origin rejection, cancellation, and the viewport matrix. The 1280×720 login view was visually inspected. Browser plugin not available; isolated Playwright was used for local app QA. The later hosted retry is recorded below; the owner confirmed account selection and successful sign-in on the first attempt.


## Hosted release candidate — 14 October 2026

- Stable app origin: https://stride-chi-plum.vercel.app (Vercel Hobby, project `stride`).
- The owner reported saving this Site URL and five app callback/query variants in Supabase URL Configuration while keeping local entries. The owner then completed the Google browser journey on this host and confirmed the existing Dashboard/course were visible.
- A live native Google POST returned a no-store 303 to the existing Supabase project with the correct HTTPS app callback. The owner later confirmed consent completion and return to Dashboard on the stable URL. The automated request itself only proves the handoff.
- The existing Google client was originally created for External testing with local origins. On 14 October, the owner checked Audience and reported Publishing status **In production**. A genuinely new-account hosted signup still needs a browser check; production status does not establish brand/domain verification. Before public launch, review [Google production policy guidance](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance): separate test/production projects, only necessary scopes, a descriptive public homepage, verified domain ownership and appropriate branding. Do not label the test client as a verified public integration.
- Google client secrets remain in the Supabase provider dashboard. No secret is needed in this app or in Vercel's browser environment.


## Account selection and the reported onboarding skip — 14 October 2026

The owner initially reported an error during the proposed new-account test, then clarified that sign-in did not complete immediately and onboarding was skipped. A read-only hosted check found zero accounts created in the previous hour. The latest signed-in account had been created earlier that morning and already had `onboarding_step = 4`; the returning owner's other account also had completed setup. This attempt therefore did not establish a fresh-account signup failure. No account or onboarding state was reset.

Google initiation now requests `prompt=select_account` so the learner explicitly chooses the intended Google account. Existing completed profiles still open Dashboard; a new profile at step 0 resumes `/onboarding/interests`. The initial delay/failure was not reproduced or attributed conclusively. Failure-only initiation diagnostics now identify configuration, provider-settings, client or authorization-URL stages with safe categories/status; no URL, email, token, cookie value or provider error body is logged.

References: [Google account-selection prompt](https://developers.google.com/identity/openid-connect/openid-connect#authenticationuriparameters), [Supabase OAuth](https://supabase.com/docs/reference/javascript/auth-signinwithoauth).

The account-selection update is deployed on the stable URL (`dpl_9CBC9QLqiSSBagb5n3v5gckEJtdR`). Live read-only handoff checks verified `select_account` both in the Supabase authorization URL and in its actual Google redirect, with Secure PKCE cookies and the correct HTTPS app callback. Five Node auth checks, three focused browser checks, TypeScript, targeted ESLint and local/hosted builds passed. The owner then retried the stable URL and explicitly confirmed that the account chooser appeared and sign-in succeeded on the first attempt. This closes the requested manual retry for the reported interaction. The original failure cause remains unproven, and this returning-account check does not establish genuinely new-account onboarding.
