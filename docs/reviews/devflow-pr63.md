# DevFlow Hub — PR 63 review preparation (2026-12-03)

Targeted source and CI review of resource limits, connection lifecycle and private staging; not an exhaustive audit, independent approval or deployment authorization.

- PR: https://github.com/danielatorresalmeida/DevFlow_Hub/pull/63
- Base: df635b95b7b4df0f3bdc03b41e4ac36e49961e59 (#62)
- Head: 622facbbb642c441ae779d2743ff8577eafb6d73
- Compare: 80 commits ahead, 0 behind, 40 changed files, mergeable against current feature base.
- CI: https://github.com/danielatorresalmeida/DevFlow_Hub/actions/runs/47100515612, December 3. All five jobs passed. Default backend suite 321 counted, 8 skipped, 313 executed without failures/errors. Dedicated PostgreSQL suites executed 3+3+2 tests separately, with actual concurrent quota and isolation checks before/after reset. Frontend 93 tests in 22 files, lint/build successful; npm zero findings at time of run. Browser QA 24 ordinary plus 11 demo captures, zero recorded findings/page errors. Container staging ran 14 monitor tests and real smoke checks for default-closed mode, isolated allocation, restricted routes, ingress body cap, revocation, security response headers and private TLS spoof resistance (13 rate-limited requests). This evidence is for the exact CI head, not an actual public AWS release.

## Reviewed limits and boundaries

- PostgreSQL private record counters serialize inserts/deletes transactionally, roll back with failed transactions and reset through truncate triggers. Per slot: projects 25, tasks 100, documents 60, memberships 150; project/task descriptions 8192 bytes and document content 16384 bytes. These bounds are not physical disk quotas. Hosted startup verifies marker/role/database and required counters/triggers/constraints. Existence checks are not a full integrity attestation of the database or proof against a malicious database administrator.
- DemoRoutingDataSource requires a scoped lease, checks ownership before connection acquisition and after shared reset fence, tracks unpooled physical connections and detects escaped resources. Exclusive reset fences prevent reset during outstanding cooperating connections. Do not substitute pools or claim distributed fencing or complete network-partition safety.
- Compose staging declares memory limits of 1024 MiB backend, 768 MiB DB, 128 MiB web (1920 MiB combined), CPU caps 1/1/0.25, bounded pids, DB max_connections 30, log rotation, read-only backend/web with limited tmpfs and dropped capabilities. CPU caps sum to 2.25 vCPU, not a reservation or guarantee of throughput. The database and API networks are internal; only web is bound to host loopback 8081. The optional private TLS overlay is separate, not a public ingress configuration.
- Nginx bounds body size to 32 KiB and has per-IP and aggregate API/admission/concurrency limits; headers include no-store on API responses, nosniff, frame denial, CSP and referrer policy. Private TLS overlay tests trusted proxy identity and spoof resistance. Public proxy/CDN trust, actual client-IP preservation and capacity still require review.
- Monitoring performs read-only health checks, alerts and deduplication; it does not allocate sessions or independently prove both slots ready. Local monitor cannot notify a total host/network outage. The host storage monitor and automatic shutdown controls are separate mechanisms.
- Recorded private AWS evidence in deploy/demo/README.md: earlier exact revisions, private host smoke and two visitors with read-only requests, 2 GiB dedicated ext4 storage and mount guards, synthetic critical-storage shutdown, actual private Discord delivery with simulated failure/recovery, private closed-mode TLS test. These are owner-reported historical host observations, not current host inspection or latest-head deployment. No real disk-full/WAL exhaustion test or sustained mixed-write load proved. The 256 MiB WAL checkpoint target is soft. Do not regenerate secrets on retained volume, delete retained data, or open public ports.

## Gates

- Complete sequential review and human approval of #53, #60, #61, #62, #63. Preserve ancestry, recheck current base/head, CI and actual diff after each intended integration. #63 is draft. No merge in this review.
- For any private deployment, confirm exact reviewed image/source revision, reproducibility of host-specific mount/service/timer scripts, dedicated filesystem identity and recovery. Test actual elapsed-time expiry and restart, independent watchdog/settlement, storage pressure response and mixed workloads. Verify host billing/credits and approval-controlled on-demand lifecycle.
- Keep one runtime, no shared production DB, no public file transfers; no DNS/TLS/firewall/permissions/cost changes without approval. Use pinned reviewed image digests for a release; current tags are rehearsal choices. Independent outage detection remains open.
- No claim of WCAG certification, zero security risk or public readiness. Public hosting remains blocked until operational and independent review gates pass.

## Interview evidence

Implemented database-enforced record/byte budgets and transactional counters, lease-scoped connection lifecycle, isolated Docker services, bounded ingress, private HTTPS validation and read-only health/alert checks. Demonstrated behavior with real PostgreSQL concurrency/rollback tests, browser QA, container smoke and monitoring tests. Historical private EC2 rehearsal is distinct from the final CI candidate and does not establish a public deployment.

## First review round complete

The five scoped reviews are documented in devflow-pr53.md, devflow-pr60.md, devflow-pr61.md, devflow-pr62.md and this file. Next: review the independent project PRs and prepare the actual integrated release candidate only with explicit sequential approval. Do not confuse these records with formal GitHub review approval or permission to deploy.
