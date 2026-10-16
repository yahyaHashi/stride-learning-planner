# Stride platform integrations: feasibility and delivery plan

Research date: 15 October 2026. Planning only; no external platform account, paid service, credential or integration has been created.

## Product objective

Connect authorized external learning activity to identified course/module completions so Stride can award the owner's agreed 5 XP per completed module, without treating a typed session title or generic course percentage as a completed module. The separate agreed values remain 5 XP for reaching allocated study time, 8 XP for an eligible contribution and 15 XP at the five-day streak milestone; their outstanding definitions remain in RANKING-PROPOSAL.md.

Current app progress is manually entered. Google sign-in authenticates the Stride user; it is not an authorization grant to read their learning-platform account. No production synchronization is implemented.

## What the official sources establish

### Coursera: organizational API access is documented

Coursera's getting-started guide explicitly addresses Business/Campus/Government customers. It describes organization-admin app registration and OAuth bearer tokens; LMS/LXP integrations are directed to the Solutions Architects team through the customer's Account Manager or Customer Success Manager.

The enrollment-report schema describes reports for users managed in an organization's account, including course completion, overall progress and approximate course-learning hours. It explicitly notes that a course may be completed while overall progress is below 100%, because completion depends on graded requirements. Another documented endpoint returns Skillset progress, which is not proof of individual module completion.

Consequences for Stride:

- The documented route is a potential authorized organization/program integration. It does not establish a public, self-service connection for every independent Coursera learner or their learning outside the program.
- API availability for Stride, commercial terms and permitted usage require provider confirmation. No price or access approval has been verified.
- The sources reviewed do not establish a module/item-completion endpoint sufficient for the 5-XP module award. Confirm item/module identifiers, hierarchy, required items, completion semantics and timestamps with Coursera before enabling it.
- Do not infer completed modules from a course percentage, elapsed browser time or a typed title. Do not interpret a course report's approximate hours as proof that a specific Stride daily target was met.

Sources:

- https://dev.coursera.com/get-started
- https://dev.coursera.com/docs/coursera-for-business-api-product/1/types/EnrollmentReportResponse
- https://dev.coursera.com/docs/coursera-for-business-api-product/1/routes/api/rest/v1/enterprise/programs/%7BprogramId%7D/skillsets/learner-progress/get

### Udemy: Business reporting and xAPI are documented

Official Udemy Business documentation describes admin API credentials, REST/GraphQL APIs and xAPI progress/completion events. It also describes learner/course activity reporting and lecture/quiz-level fields. This is a possible organization integration; the documentation reviewed does not establish a general OAuth progress connection for independent personal marketplace accounts.

Confirm account/plan eligibility, integration approval, event granularity and terms before choosing this route. Lecture completion is not automatically equivalent to the Stride definition of a module.

Sources:

- https://business-support.udemy.com/hc/en-us/sections/4419908023959-Account-Settings
- https://business-support.udemy.com/hc/en-us/sections/4419770735767-Reporting-General
- https://partnersupport.udemy.com/hc/en-us/articles/17361835464087-Summary-of-Available-APIs

### YouTube: playback integration inside Stride is feasible

The official IFrame Player API exposes player-state events, including ended, and playback position. For videos permitted to embed, Stride can build a viewer and record observed playback within that viewer. Define an explicit video-to-lesson/module structure for a learning path.

Observed playback is not proof of attention, understanding, external course completion or the learner's watch history outside Stride. An ended event alone is insufficient: seeking to the end must not mark a whole module watched. Any progress rule needs coverage accounting, deduplication and server-side checks, and remains client-observed evidence rather than provider-certified completion.

Source: https://developers.google.com/youtube/iframe_api_reference

### OpenAI Academy and Claude Academy: access still needs investigation

The official Academy pages reviewed describe learning experiences and account access but did not establish a documented third-party learner-progress integration grant. This is a research limitation, not proof that a private/partner API does not exist. A model API key or Claude/Google sign-in should not be treated as Academy-progress access.

Sources reviewed:

- https://academy.openai.com/public/clubs/builders-etkn1/resources/welcome-to-the-openai-builder-community
- https://academy.claude.com/help/faq

## Integration flow after access is approved

1. Establish provider-approved access and learner identity/consent for the permitted program or account scope.
2. A server connector reads the permitted source records or receives authenticated events. Select synchronization timing from actual provider capabilities/rate limits; do not promise real-time sync before confirmation.
3. Map stable external learner/course/module IDs to Stride records. Validate completion semantics and account ownership. Preserve provider event timestamps and sync timestamps separately.
4. Detect a first completion of an identified module. Save its evidence/source and create one 5-XP scoring event using a unique provider/account/course/module key.
5. Recompute the agreed daily/weekly/monthly standings from the shared ledger. The selected-study-day/timezone rules still require agreement.
6. Surface connection state, last successful sync, evidence source and errors. Disconnect revokes/stops further access under the provider's capabilities; do not silently relabel manual history as provider-verified.

Store secrets/tokens only on the server with appropriate account isolation. User-facing controls should explain what data is connected and allow disconnection. No provider password or browser session cookie should be collected as a substitute for approved access.

## Evidence levels in the UI

| Label | What it means |
| --- | --- |
| Logged by you | Learner-entered progress; no independent verification. |
| Tracked in Stride | Activity observed inside Stride, such as timer or embedded-player playback; no external completion/attention claim. |
| Synced from provider | Exact source event received through approved access; show whether it is a course, module, lecture or other event. |
| Evidence reviewed | A specified completion claim was manually reviewed against evidence; do not imply module completion or account ownership from an unrelated/public certificate alone. |

Certificate evidence generally concerns the stated credential/course. It must not manufacture per-module awards. Screenshots/OCR can assist a review but cannot establish authenticity on their own.

## Recommended sequence for this project

1. **Coursera feasibility first:** seek confirmation of Stride's eligibility, consumer-account scope and module-level data. Prepare a short product/integration brief before considering any paid arrangement. Do not contact providers or accept terms on the owner's behalf without authorization.
2. **Foundation in parallel:** define source/evidence fields, stable module identity, a connector contract and one scoring ledger. Test with isolated fixtures. Do not ship a functioning-looking Connect button for an unavailable provider.
3. **One authorized pilot:** if Coursera approval is obtained, use a designated learning program and consenting accounts to verify actual semantics, duplicate events, corrections, expiration and synchronization errors.
4. **Optional earlier integration:** if the owner wants a working public-content pilot, choose a small YouTube learning path with embeddable videos. Label the result as Stride-observed playback and agree the module-completion rule; it is not Coursera synchronization.
5. **Expand by proven access:** add Udemy/Academy connectors only when authorized data and semantics are confirmed. Retain clearly labeled manual progress for unsupported courses, subject to the ranking eligibility policy the owner chooses.

## Questions for Coursera

- Can Stride integrate as a public learning companion, or only for a contracted organization's enrolled program learners?
- Can individual consumer learners grant read-only access? What is the approval/consent process and accessible data scope?
- Which endpoints expose curriculum module/item IDs and completion timestamps? How are required/optional and graded/ungraded items represented?
- What does course completion mean relative to module completion and overall percentage?
- Are learning-time values event-level or approximate aggregates, and can daily boundaries/timezones be reconstructed accurately?
- What are the sandbox, scopes, rate limits, change-notification/event, revocation and data-deletion requirements?
- What contractual plan, fees or partner approval apply to this use case?

No answers to these access/commercial questions have been received yet. This plan prepares the work without implying an available universal connection.

## Implemented foundation — 15 October 2026

The approved groundwork is now implemented: owner-private connection metadata, stable provider module IDs, server-only completion ingestion, a deduplicated +5 XP module ledger, -5 correction events, and an owner disconnect action. Settings → Learning platforms explains actual availability and manual source labels. There is no active external connector or universal personal-account Coursera sync. Existing manual progress and XP formulas are unchanged.

See [the implementation contract](../app/docs/LEARNING-INTEGRATION-CONTRACT.md) for the data flow, RPC boundary, tests and remaining provider-access work. No provider was contacted, no paid plan accepted and no real account learning was fabricated.

A [draft Coursera eligibility inquiry](../app/docs/COURSERA-ACCESS-BRIEF.md) is prepared for owner review. It has not been sent.
