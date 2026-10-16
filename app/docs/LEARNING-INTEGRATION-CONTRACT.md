# Learning integration foundation

Implemented 15 October 2026. This is the storage, authorization and event-processing foundation for an approved connector. **No external provider connector, OAuth account-linking flow, polling job or webhook receiver is active.** Google sign-in authenticates Stride accounts; it does not grant course-progress access.

## How the pieces fit

```mermaid
flowchart LR
  P[Approved provider data] --> C[Server connector]
  C --> V[Validate learner, course and module completion]
  V --> M[Save identified module once]
  M --> X[Append 5 XP event]
  X --> R[Future agreed ranking calculation]
  U[Learner-entered progress] --> L[Existing session history]
```

The server connector and ranking aggregation remain future work. The module RPC and storage between them are implemented and tested. Existing manual units, course percentages, session XP, dashboard totals and rankings are unchanged; they are not silently converted to externally verified modules.

## Stored data and boundaries

- `learning_connections`: one immutable provider-account identity per learner/provider, with connection state, module capability and last successful module-ingest timestamp. Provider/account identity is globally unique. No access token, secret, password, provider email or raw response is stored in these public tables.
- `provider_module_completions`: stable connection/course/module IDs, module title, provider completion time and recording time, optional local course mapping, correction time/reason. Deleting a local course clears the mapping but retains deduplication evidence. Re-adding the course cannot re-award the same source module.
- `learning_xp_events`: one `module_completed` +5 event per completion and, if corrected, one `module_completion_reversed` -5 event. Rule version `verified-module-v1`. No per-minute, target, contribution, course or streak awards were added in this phase.
- All three tables enable RLS. Signed-in learners can select only their own rows. Anonymous users cannot read them. Clients cannot create connections, claim module completions or edit XP.
- The server connector's role has explicit minimum table/column privileges; Supabase's default `service_role` table grants are revoked for these three tables. Source identities and ledger rows cannot be rewritten/deleted by that role. Account deletion by the database administrator still cascades associated records.
- No service key was added to the browser or app environment. A future connector must run in a trusted server environment with its credentials managed separately.

## Trusted connector contract

Before enabling a connection, establish approved provider access, consenting learner identity and exact completion semantics. `module_completion_enabled` stays false until a module-level source is confirmed. A course completion percentage, topic title, lecture playback event, approximate time total or certificate must not be substituted for a module completion.

The trusted connector invokes `record_provider_module` with:

| Parameter | Meaning |
| --- | --- |
| `p_connection_id` | Existing approved, connected, module-capable connection |
| `p_course_id` | Stride course belonging to that learner and provider |
| `p_external_course_id` | Stable provider course ID |
| `p_external_module_id` | Stable provider curriculum module ID |
| `p_module_title` | Provider module title, for display |
| `p_completed_at` | Actual provider completion instant, not sync time |

The function is `SECURITY INVOKER`, executable only by `service_role`. It validates connection state, course ownership/provider and completion time, locks the connection to serialize retries, normalizes surrounding ID whitespace and inserts a completion plus +5 XP atomically. Duplicate retries return the same completion ID. A new provider event ID for the same module cannot generate a second award.

`retract_provider_module(p_completion_id, p_reason)` is also server-only. Corrections retain the original evidence and append one -5 reversal; retrying the correction is harmless. Replaying a retracted completion is rejected pending explicit review. Reinstatement and provider-account replacement require a separate reviewed design; neither silently creates another award.

Connection owners can call `disconnect_learning_connection` through the same-origin authenticated `DELETE /api/integrations` route. Its public function is an invoker wrapper over a narrow private function that checks `auth.uid()`. It changes only that owner's connection to disconnected and disables module ingestion, retaining saved learning. Provider-side token revocation must be supplied by the actual adapter; the UI explains users can revoke access in the platform account too. No arbitrary provider-event POST endpoint exists.

## User-facing behavior

Settings → Learning platforms (`/settings/connections`) shows real owner-scoped connection metadata when present and clearly states current sync availability. There are no working-looking Connect/Sync buttons for unavailable integrations. Coursera/Udemy require approved access; Academy/YouTube courses remain manually tracked. The My Courses source link explains **Logged by you**. No existing session is mislabeled as provider-synced.

## Verification

- 80 Node/PostgreSQL checks passed, including ownership, unauthorized ingest, duplicate retries, correction retries, course deletion/re-import, disconnect and restricted connector privileges.
- Six desktop/mobile browser checks passed for source/settings navigation, manual save regression, route protection, same-origin requests and rejected client event POSTs.
- Layout inspected at 320, 768 and 1440 pixels with Open Sans loaded and no horizontal overflow.
- Hosted PostgreSQL rolled-back fixtures verified trusted-role ingest, one +5 award for duplicate delivery, owner isolation, denied client claims, disconnect and one -5 correction. Follow-up counts confirmed no connections, completions or XP events persisted.
- Advisors were reviewed. New foreign keys have covering indexes. Existing public community/learning definer-function warnings and disabled leaked-password protection are outside this change; see the readiness record. Newly created indexes can show unused-index information until actual traffic exists.

## Before the first real connector

1. Resolve the provider questions in `../../docs/PLATFORM-INTEGRATIONS.md`; no access approval or commercial terms have been received.
2. Implement only the approved scopes and exact provider module semantics. Keep credentials server-side, implement actual revocation and safe retry/error handling, and decide the intended historical sync window.
3. Review privacy text and learner consent for the actual imported fields and retention. Use designated consenting pilot accounts.
4. Agree timezone/selected-day/ranking eligibility and historical-XP migration rules in `../../docs/RANKING-PROPOSAL.md` before using the new ledger for standings. Do not add its points to the old session formula and double-count modules.
5. Test a real module completion, duplicate delivery, correction, unlink/revocation and account isolation before offering public connection controls.

## Ranking phase update — 15 October 2026

The following phase now consumes verified module/correction events into the shared `ranking_awards` ledger, together with daily-target, peer-Helpful and first-five-day awards. Existing manual session history remains; current scoring/standings use the new version from its activation instant. The earlier statements in this document about unchanged legacy formulas describe the initial foundation release, not the later ranking release. See [current rules](../../docs/RANKING-PROPOSAL.md). No external provider adapter/access is active yet.
