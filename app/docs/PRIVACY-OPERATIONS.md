# Stride privacy and community request handling

Owner procedure accompanying policy version 1.0, effective 14 October 2026. This documents manual operations; it does not add an automated deletion, export, moderation or email-delivery feature. Do not execute a real account change merely because this runbook exists.

## Contact and intake

The approved operator is Yahye Abdi Hashi. The initial release is for adults aged 18 or older. Signup states this requirement; the app does not collect dates of birth or verify age. Investigate reports of underage accounts manually and resolve their access and information under the applicable rules.

The public contact is `yahyeabdihashi189@gmail.com`, approved by the owner. Review incoming account/privacy/community reports in that mailbox. Keep any case notes in private operator storage, not Git, app logs or a public study group. Record receipt, the request scope, verification status, any applicable response deadline, actions and the reply. Check the response obligations applicable to the requester; a support workflow does not establish legal compliance in every launch region.

Acknowledge and clarify the request manually. Do not ask for account passwords, Google/Supabase sign-in codes, session cookies or an identity document by default. No support or policy-update email is sent automatically by this app. Obtain the human operator's authorization before any outbound message sent through agent tools.

## Verify ownership

For access, correction, export or deletion, look up the account through the authorized Supabase admin connection. Do not trust a display name, a screenshot or an email address typed in a request as proof. Send a fresh ownership-confirmation request to the email already associated with that account and require a reply in that support conversation before acting. A case reference is not an authentication code; never request a Google or Stride login code. Do not change the verification destination to a replacement address supplied in the request.

## Copies and corrections

Use existing profile/preferences controls where sufficient. A manual copy must be limited to the verified account's own profile, courses, sessions, rest days, bookmarks, notification preferences and relevant authored records. Exclude password hashes, access/refresh tokens, other users' private records and provider credentials. Share the result privately with the verified requester. Inspect the exact output before sending it; no public Storage bucket or public group resource is an acceptable delivery channel.

## Account closure or deletion

1. Inventory dependencies read-only. Profiles, courses, personal sessions and other records cascade from the Auth identity. Owned groups also cascade, including content contributed by other members; deleting an authored root post may delete others' replies. Storage files are separate from database rows. Check owned groups, authorship, resource files and avatars before planning the action.
2. Explain irreversible effects to the verified requester and obtain confirmation of the exact scope. Resolve owned-group/content consequences before deletion. Do not silently delete a shared group as part of a vague account-support request.
3. End/revoke refresh sessions and prevent further sign-in through the supported admin controls. Existing access JWTs can remain usable until expiry: sign-out or Auth-user deletion is not proof of immediate token invalidation. Wait for the configured access-token expiry or use a tested account-specific access block before final cleanup. Do not weaken RLS or global Auth settings.
4. Inventory and remove the account's owned Storage objects using the Storage API/dashboard, including avatars and resource paths. Do not delete Storage metadata directly with SQL. Recheck for uploads before deleting the Auth identity; provider rules can prevent deleting a user who still owns files.
5. With separate explicit authorization for the concrete destructive action, perform the supported Auth-user deletion. Verify that the intended live profile/learning/membership records and files are gone and that unrelated accounts remain intact. Check owned-group effects against the confirmed plan.
6. Explain what was deleted and any specifically retained record/reason. Provider logs, caches or backups have separate lifecycles; never promise immediate erasure from every backup. A restored backup must have applicable completed deletion requests reapplied before access is reopened.

Do not run these steps against the user's current account for QA. Test destructive workflows only in an authorized isolated environment with appropriate data.

## Community reports and account restrictions

Review the linked content and group access context through the admin connection. Do not grant a reporter access to a private group just to investigate. Document the rule involved and the narrow action needed. Use available owner/admin controls for content or membership; do not claim an in-app report/review queue exists. Explain an action where appropriate and allow an email request for review, without exposing another learner's private information.

## Retention and policy changes

The live app has no automatic inactivity-deletion schedule. Archiving a course keeps its history. Retain request notes only as needed for the case, a specific dispute or an applicable legal obligation; periodically review them instead of leaving an unlimited support archive by default. Inspect provider retention settings rather than inventing backup or log deletion periods.

For a material policy/Terms change: update the version/effective date in `lib/legal-policy.ts`, describe what changes and when it takes effect, provide the promised prominent service notice, and obtain any legally required additional agreement before applying the change. The current app does not store per-user acceptance of policy versions; publication alone is not proof of renewed consent. Do not silently introduce optional tracking, advertising, new sharing or minors' accounts under the current policy.

## Scope of the published documents

The pages describe actual app behavior and this manual support process. They are not a claim of a lawyer's review, a universal legal-compliance certification or a completed international-transfer assessment. Before expanding the service to regulated use cases or additional audiences, review the controller identity, applicable territorial duties and provider arrangements with suitable expertise.


References checked for this release: [Your Europe privacy-notice guidance](https://europa.eu/youreurope/business/growing/digitalising/securing-website/index_en.htm), [FTC privacy promises](https://www.ftc.gov/business-guidance/privacy-security), [Supabase account deletion / JWT and Storage limits](https://supabase.com/docs/guides/auth/managing-user-data), [Supabase Privacy Policy](https://supabase.com/privacy), [Vercel Privacy Notice](https://vercel.com/legal/privacy-notice). Provider notices describe provider practices; they do not make Stride compliant automatically.

## Ranking data — policy version 1.1, 15 October 2026

Participation defaults off. Joining publishes display name, aggregate XP and field standings to signed-in learners. Leaving removes that standing; private scoring records remain for the account. Group standings require membership and contain only that group's contribution XP. Helpful markers are owner-private; member-facing summaries expose count and the caller's own mark only. Award snapshots/corrections are private. Verified account deletion cascades these records, including marks; removing a marker's final Helpful signal can correct the contribution author's award. No self-service deletion/export was added.
