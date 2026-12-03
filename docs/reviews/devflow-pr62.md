# DevFlow Hub — PR 62 review preparation (2026-12-03)

Targeted source and CI review of local demonstration isolation. Not an exhaustive security audit, formal independent approval or authorization to deploy.

- PR: https://github.com/danielatorresalmeida/DevFlow_Hub/pull/62
- Base: 8902571817585377056e7e8e3d266c72f0304fd3 (#61)
- Head: df635b95b7b4df0f3bdc03b41e4ac36e49961e59
- Compare: 94 commits ahead, 0 behind, 39 changed files; mergeable against current feature base.
- CI: https://github.com/danielatorresalmeida/DevFlow_Hub/actions/runs/46519157016 (run 276, November 30). Backend, frontend, PostgreSQL and Chromium all passed. Backend default suite reports 318 tests, 6 skipped, no failures or errors; 312 executed successfully. PostgreSQL job explicitly executes six focused routing/session/reset/profile tests separately (3 + 1 + 2). Frontend reports 93 passing tests in 22 files. Browser job reports 24 normal application and 11 demo captures, zero recorded findings/page errors. npm reported zero vulnerabilities at the time. These are historical CI results, not current live deployment evidence.

## Reviewed boundaries

- DemoRuntimeConfiguration requires explicit demo-validation configuration, loopback listener, disabled normal bootstrap, file transfers and cleanup, no schema generation and no open-in-view. Separate HTTP switch defaults to deny-all. Distinct normal/demo JWT keys and issuers. Two allowlisted database URLs with distinct app/reset identities.
- DemoLeaseRegistry maintains two process-local slots, initially quarantined; lease duration 15 minutes, six concurrent permits per slot, default 600 requests and 120 writes per lease. Revocation/expiry moves to draining; reset waits for permit release and only a matching verified reset ticket restores READY. These are configured limits, not measured production capacity.
- DemoSessionAccess verifies token and actual active synthetic USER in routed slot; DemoRoutingDataSource requires a scoped lease before transactions, checks database identity on connection acquisition and has no default target. Caller-selected credentials and asynchronous dispatch are denied.
- DemoLocalHttpFilter explicitly allows method/path combinations, disables async dispatch, rejects transfer encoding and declared bodies over 32 KiB, permits only JSON for nonempty mutation bodies and rejects bodies for GET/DELETE/allocation/exit. Unavailable credentials return 401, busy valid scope 429. Explicit exit revokes the exact verified lease. This is a declared-length local boundary, not a proven external ingress byte cap.
- DemoSlotReset requires verified database, current/session role and distinct protected marker, transactional locks, explicit tables and TRUNCATE RESTRICT (no CASCADE), canonical fixture and no unexpected attachment state. Failure keeps slot quarantined. No reset against user data is authorized.
- DemoExclusiveOwnership obtains two dedicated database session advisory locks and checks connection validity before new scopes/maintenance. No automatic reconnect. This is NOT distributed fencing; a request admitted before lock loss or escaped connection may still have resources after ownership loss. Review downstream #63 protections and failure tests before hosting.

## Release gates

1. Preserve stack order #53 -> #60 -> #61 -> #62 -> #63. Revalidate each intended merge candidate and obtain independent human approval. This review does not merge or publish.
2. Keep regular application mode and demo storage/configuration separate; prohibit public access to the loopback validation profile. No actual user databases or real visitor data in fixtures. Never point reset credentials at a non-disposable installation.
3. Review #63 resource budgets, ingress, runtime connection lifecycle and host protections before any private hosted pilot. #62 alone lacks final record/disk/ingress safeguards. New allocation is not charged to an existing lease; admission throttling needs independent protection. Ownership checks are not proof of safe behavior during all in-flight failure cases.
4. Browser clock simulation verifies UI expiry only; backend lease/token tests cover expiry logic, but actual elapsed-time hosted expiry/reset and recovery need rehearsal. Automated axe is not WCAG certification.
5. Before real AWS operation, verify cost/credit plan, private storage mappings, resource usage, separate credentials, process ownership, safe shutdown, monitoring, recovery, actual HTTPS and approval workflow. Do not expose service or alter DNS on the basis of CI.
6. Comments in prototype classes and early architecture sections describe earlier unwired phases; final source and dated test evidence take precedence. Update stale documentation when consolidating the release.

## Interview evidence

Designed an opt-in two-slot demonstration with per-visitor PostgreSQL isolation, short-lived lease-bound tokens, restricted API operations, bounded request budgets, and transactional reset/quarantine. Validated independent data mutations, denied routes, explicit revocation and reset through real PostgreSQL and browser integration tests. The candidate is not an approved public deployment; final resource guards and operational testing remain separate.
