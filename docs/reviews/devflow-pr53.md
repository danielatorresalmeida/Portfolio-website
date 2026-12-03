# DevFlow Hub — PR 53 review preparation (2026-12-03)

Scope: targeted review of authorization and migration paths, not exhaustive audit or independent approval. No merge or deployment authorized.

- PR: https://github.com/danielatorresalmeida/DevFlow_Hub/pull/53
- Base: 14e65248b1163c986571de1c999baff42ed71b60
- Head: f6debda48cebf4e5cd0bb4a458a9ba0e18a5a6ca
- GitHub compare: 14 commits ahead, 0 behind, 43 files; reported mergeable.
- CI: https://github.com/danielatorresalmeida/DevFlow_Hub/actions/runs/46462511839 — Backend and Frontend success. Job logs report 283 backend tests, zero failures/errors/skips; 53 frontend tests across 12 files, lint and build successful. Frontend install reported 18 dependency findings (12 moderate, 6 high); do not treat successful build as clean audit. The later local dependency update is not evidence that this PR head is fixed.

## Reviewed boundaries

DocumentService calls the active collaborator resolver before document access, enforces exactly one parent, uses project membership or standalone task assignment, and authorizes original and destination before modifying the entity. Global ADMIN is not a document permission bypass. The tests cover hidden IDs, outsider operations, legitimate CRUD, VIEWER restrictions, assigned contributor restrictions, destination denial with unchanged state, inactive identity, and administrator without membership. SystemAuthorizationService checks current database role. InitialAdminBootstrap is conditional, refuses an existing admin, and validates credentials; it is not a concurrent multi-instance provisioning mechanism.

| Role in project | Read | Create | Edit/delete |
|---|---|---|---|
| OWNER/MANAGER | yes | yes | yes |
| CONTRIBUTOR | yes | yes | no |
| VIEWER | yes | no | no |
| No active membership | no | no | no |

Standalone task document access is scoped to current assignee. Review of these specific paths revealed no new concrete bypass; that is not a whole-application security sign-off. The attachment metadata boundary is explicitly deferred to dependent PR #60. Do not expose the demo after #53 alone.

## Gates before integrating / deploying

- Reconfirm current base/head, CI, branch rules and required human review; no self-approval or bypass. The older PR description refers to earlier commits and test dates.
- Preserve the stack ancestry: #53 then #60, #61, #62, #63. Compare and test each intended merge candidate before moving to the next.
- Existing database: review backups and restore procedure, apply database/migrations/20260801_add_system_roles.sql before starting updated application. Migration maps null roles to USER, preserves existing non-null roles, and enforces allowed values. Explicitly provision administrator if needed; disable bootstrap before subsequent starts. Do not delete existing accounts automatically.
- Treat the documented earlier PostgreSQL tests as historical evidence; current CI uses H2. Verify migration against isolated representative data and confirm schema/application compatibility before an actual release. If rolling back, review old application's compatibility with migrated schema; do not blindly reverse the migration.
- Confirm dependency advisories on actual combined release. Local npm changes must be committed and CI-validated before claiming remediation.
- Do not use real credentials, change AWS, or publish a public demo in this review.

## Interview evidence (accurate wording)

Implemented service-layer resource authorization in a Spring Boot application, with project membership rules separate from global administrative privileges. Used negative HTTP integration tests to verify forbidden operations and checked that a failed reassignment leaves data unchanged. The PR's recorded CI passed 283 backend and 53 frontend tests. The broader release is still under review.
