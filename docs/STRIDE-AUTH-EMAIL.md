# Stride confirmation email

## Prepared template

- Subject: **Confirm your email for Stride**
- HTML: `app/supabase/templates/confirmation.html`
- Preview: `docs/verification/email/confirmation-desktop.png`
- Inline styles and presentation tables; no remote images or web fonts required.
- The button and fallback link use Supabase’s `{{ .ConfirmationURL }}` variable. Keep that variable intact; it carries the signup verification link and redirect.

## Hosted status — 13 October 2026

The template is prepared locally, **not activated in the hosted project**. The Stride Development dashboard explicitly shows: “Set up custom SMTP to edit templates”. Its Free plan uses Supabase’s default email service, so the default subject and body remain in use.

Supabase changed this for new Free projects on 3 June 2026: [official changelog](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier).

## Activate with a branded sender

1. Use an email provider with SMTP and a domain you control. Verify its required DNS records. Enter provider credentials privately in **Authentication → Emails → SMTP Settings**.
2. Set sender name to **Stride**, and sender email to the provider-verified address on that domain. Do not use an invented or unverified address.
3. In **Emails → Templates → Confirm sign up**, paste the subject above and the HTML template, then save.
4. Test a new signup or resend confirmation to an address you control. Check subject, From name/address, layout, fallback link and successful confirmation back to the app.

Pro also exposes template editing with Supabase’s service, but a sender address on your own domain still needs custom SMTP. No upgrade, provider account, credentials or DNS changes were made in this task.

## Local development

The local Supabase config now references this template. Existing local email-confirmation behavior is preserved. This config does not update hosted settings. The visual preview uses a dummy URL, not a real token.

Reference: [Supabase template variables](https://supabase.com/docs/guides/local-development/customizing-email-templates), [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp).
