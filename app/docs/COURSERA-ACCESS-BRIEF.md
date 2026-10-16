# Coursera access inquiry — draft for owner review

Prepared 15 October 2026. This has not been sent. It is an eligibility inquiry, not a partnership claim or acceptance of commercial terms.

## Product

Stride is an independent learning companion for adults aged 18+. Learners save course links, plan sessions, log their learning and participate in study groups. The current app is at https://stride-chi-plum.vercel.app, with Privacy and Terms pages at `/privacy` and `/terms`. Today, course progress is entered by the learner. Google sign-in provides Stride authentication only.

## Intended integration

With approved access and learner consent, Stride would read completion records for the learner's permitted courses, preserve source identity/timestamps, and recognize identified module completions once. The proposed module rule is 5 XP per confirmed module; corrections would reverse the original credit. Course links would continue to open learning on Coursera. Stride does not need course media, quiz answers or unrelated account activity for this use case.

## Clarifications requested

1. Is Stride eligible as an independent public learning companion, or is access limited to a contracted organization's program learners?
2. Can an individual personal Coursera learner grant read-only progress access? If available, which authorization flow/scopes and approval process apply?
3. Which supported endpoints provide stable curriculum module IDs, learner completion state and actual completion timestamps? How do module, lecture, graded requirement, course completion and overall percentage differ?
4. What are the sandbox/pilot requirements, rate limits, update/retraction events and permitted synchronization history?
5. What revocation, learner-data deletion, consent, security-review and retention requirements apply?
6. What eligibility, contract or fees apply? Please provide the requirements for review before any commitment.

## Prepared safeguards

Stride has implemented private evidence storage, stable identity deduplication, server-only module ingestion, correction events and an owner action that stops further ingestion. No Coursera connector or live data import is active. Actual provider authorization/revocation, token storage, consent and retention will be implemented against approved requirements before a designated consenting pilot.

The requested next outcome is confirmation of eligibility and relevant supported documentation. No real learner data or credentials should accompany the initial inquiry.
