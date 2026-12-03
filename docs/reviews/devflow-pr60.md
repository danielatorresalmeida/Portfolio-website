# DevFlow Hub — PR 60 review preparation (2026-12-03)

Targeted source and CI review, not exhaustive security audit or independent human approval. No merge or deployment authorized.

- PR: https://github.com/danielatorresalmeida/DevFlow_Hub/pull/60
- Base: f6debda48cebf4e5cd0bb4a458a9ba0e18a5a6ca (PR #53 head)
- Head: 0b476e51fa13d6e1b33488509055e1078e128cae
- Compare: 14 commits ahead, 0 behind, 13 changed files; mergeable against current feature base.
- CI: https://github.com/danielatorresalmeida/DevFlow_Hub/actions/runs/46469731901. Backend, Frontend and PostgreSQL integration all successful. Logs report 292 backend tests, no failures/errors/skips; 53 frontend tests across 12 files, lint and build successful. npm ci reports zero vulnerabilities on that run (2026-11-30), not a current independent audit. This resolves the dependency findings observed on #53 at the recorded #60 revision, not on #53 alone.

## Reviewed authorization

AttachmentController exposes only GET /api/attachments/{id} and GET /api/documents/{documentId}/attachments. AttachmentService.findById resolves an active identity and checks the parent through DocumentService; hidden parent and missing attachment share a 404 message. Listing checks the document before querying attachments. AttachmentMetadataResponse contains id, documentId, originalFilename, contentType, sizeBytes, createdAt, not storageKey. Unit and H2 HTTP tests cover project, project-task and standalone parents, inactive memberships and identities, unauthorized/authorized callers, and missing IDs. PostgreSQL CI builds a fresh disposable schema, seeds synthetic fixtures, runs role checks and the document API walkthrough, and exercises attachment metadata reads for owner/viewer (200), outsider/admin without membership (404), and unauthenticated callers (401). This is stronger evidence than the older PR description's pending PostgreSQL statement. The PostgreSQL run is not a migration rehearsal from the existing real database.

No new concrete bypass found in the reviewed read endpoints. Internal create remains unchanged and is not authorized by this read policy; any future public write, upload, download, or deletion route requires separate authorization, storage and lifecycle checks. No file-content route is introduced. Not an assertion of whole-application security or concurrency guarantees.

## Integration gates

- Review #53 and obtain independent approval first. Retarget #60 only after preserving ancestry and examining the actual main diff. Fresh CI on intended merge candidate; never infer main validation from a feature-parent run.
- Inspect documentation consolidation and removals (legacy database installation text and frontend/public/icons.svg). Confirm no remaining references or required instructions were lost. Current frontend build is green but does not establish that every runtime resource is present.
- The lockfile update and PostgreSQL workflow are additional scope beyond the metadata read change; retain them and verify audit again at release time. The current workflow does not explicitly gate on npm audit.
- Preserve the required migration order, existing data and account review from #53. No real database modification or AWS deployment.
- Keep public access closed pending downstream isolation and resource guards (#62/#63).

## Interview evidence

Extended document-level resource authorization to attachment metadata without exposing internal object-storage keys. Validated both permitted and denied API requests, including global administrator without project membership, using unit tests, HTTP integration tests and a disposable PostgreSQL environment. Recorded candidate CI passed 292 backend and 53 frontend tests. The changes remain pending integration and are not an upload/download implementation.
