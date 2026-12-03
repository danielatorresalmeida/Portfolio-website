# DevFlow Hub — PR 61 review preparation (2026-12-03)

Targeted source and CI review of a broad feature candidate, not an exhaustive audit, independent approval or deployment authorization.

- PR: https://github.com/danielatorresalmeida/DevFlow_Hub/pull/61
- Base: 0b476e51fa13d6e1b33488509055e1078e128cae (#60)
- Head: 8902571817585377056e7e8e3d266c72f0304fd3
- Compare: 210 commits ahead, zero behind, mergeable against current feature base. Scope includes workspace, documents/files, planning, appearance, localisation, schema and browser QA.
- CI: https://github.com/danielatorresalmeida/DevFlow_Hub/actions/runs/46496933518 — all four jobs passed. Logs show 297 backend tests (zero failures/errors/skips), 89 frontend tests in 21 files, PostgreSQL integration, Chromium 24 captures (findings=0, page errors=0), npm zero findings at time of run. This does not certify WCAG or production security.

## Reviewed boundaries

DashboardService uses ProjectService.findAll, TaskService.findAll and getStoredTimeSeconds scoped to active membership / accessible tasks; DashboardPage labels visible resources separately from global collaborator and internal-program totals. These global directory totals remain intentional existing functionality, not a new tenant boundary. Deadline fetch uses the authenticated task API. Failed deadline request does not discard the summary.

TaskService.changeStatus checks management permission, validates the requested status, rejects an active timer and only intentionally sets status. This review does not establish concurrent update/timer serialization. Calendar dates require PostgreSQL schema changes.

AttachmentFileService authorizes uploads/deletion through document management, downloads through authorized attachment reads. Upload length is bounded, names checked, server keys generated, metadata reserved before file write and rollback compensation registered. Download verifies stored size and scanner policy. Basic format screening is not malware detection. AttachmentScanPolicy defaults to disabled, trusted-local explicitly skips scanning, clamd mode uses loopback with bounded concurrent scans and fails closed on unexpected replies. Real scanner was not validated by this CI. Cleanup worker is enabled by default, checks schema on startup and processes queued managed keys; orphan reconciliation only considers matching aged regular files. Dedicated storage root, backup and recovery rehearsal remain necessary. File transfer disabled mode does not imply DELETE or cleanup disabled; check those separately. Local fixed-window request limits are not distributed or proxy protections.

## Integration gates

- #53 then #60 must be reviewed/integrated first; retarget only after checking ancestry, intended diff, current CI and independent approval. This is a large feature change, not a dashboard-only review.
- Review database/devflow_hub.sql changes (planning fields, cleanup table and triggers, quota function). Existing installation requires an upgrade rehearsal with representative disposable data and isolated object storage. Backup DB and files together, test restore, verify constraints, triggers, migration order and compatibility before any actual start. Cleanup is enabled by default; do not point candidate at real/shared file root during rehearsal.
- Review access revocation and concurrent task status/timer updates in subsequent full audit; no comprehensive concurrency guarantee.
- Keep upload/download disabled for public hosting until actual malware scanner, proxy request limits, quotas, storage isolation and recovery verified. Trusted-local is disposable test mode only.
- Browser QA is automated, not a manual visual/translation review or WCAG certification. Unknown API errors may retain original language. Review actual device and keyboard behavior. Runner flags setup-python@v5 and upload-artifact@v4 runtime deprecation; handle maintenance separately.
- Public access remains closed until #62/#63 and real AWS pilot gates pass. No merge, infrastructure modification, or deployment authorized.

## Interview evidence

Developed a bilingual React/TypeScript workspace with accessible project/task metrics, planning calendar, Kanban, permission-aware document management and theme preferences. Implemented server-side access checks and isolated attachment lifecycle protections. Validated the development candidate through Java and frontend tests, real PostgreSQL integration, and Chromium browser QA; recorded 297 backend tests, 89 frontend tests and 24 browser captures. No claim of live public release, full accessibility certification or malware-scanner production validation.
