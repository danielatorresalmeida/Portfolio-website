# OPUS and WindOps — private pilot review (2026-12-03)

Targeted source and historical CI review. Neither candidate is approved for public deployment. No AWS resources changed.

## OPUS

- [PR #2](https://github.com/danielatorresalmeida/opus-laravel/pull/2), reviewed head 292a1a4d2fa4a572e74c0780b6be3f1d76082bd6, base 88b019edb298ca032e26425a45a4f8e3a0ebcb7e. 21 commits ahead, 0 behind, 16 changed files; mergeable at review.
- [CI run 47219888998](https://github.com/danielatorresalmeida/opus-laravel/actions/runs/47219888998): both jobs passed, 4 MySQL-backed tests / 43 assertions, Docker catalogue seeded, restricted routes and private source paths checked, restart preserved catalogue.
- Middleware allows only named catalogue GET/HEAD routes and root redirect, denies other routed operations. Academic mode remains default. It is application-level read-only, not a MySQL read-only role: init runs migrations and seed using the same app credentials, and the database user can write. Before hosting inspect fixture accounts, seeder rerun behavior, route coverage and least-privilege separation. Never use original academic/user database.
- Apache serves public/ only, debug disabled, directory listing and dotfile access restricted. App attaches an ingress bridge as well as private DB network; do not claim blocked outbound traffic. PHP image health checks catalogue. App binds 127.0.0.1:8082, MySQL has no published port.
- The init service is a one-shot migration/seed job. Confirm it terminates successfully and review repeat-start semantics before retaining a volume. Never regenerate credentials against an existing volume.

## WindOps

- [PR #3](https://github.com/danielatorresalmeida/WindOps_API_NestJS_Docker/pull/3), reviewed head 60fd2aac87c5f850c4f493937a0e9ebdb0bf44d9, base 174a4d5caf064bfe322b37e03fc2895c7f55a9ee. 11 commits ahead, 0 behind, 8 changed files; mergeable at review.
- [CI run 47219893619](https://github.com/danielatorresalmeida/WindOps_API_NestJS_Docker/actions/runs/47219893619): 8 tests / 3 suites, build and ordinary Compose integration including persisted data after API restart. Private token mode checks health, missing/incorrect token, blocked unauthorized mutation, legitimate synthetic create and retained status.
- Global guard validates config before boot and compares token digests with constant-time comparison. Only actual health handler exempt. Token gate is shared private access, not individual identity, tenant isolation or public authorization. Ordinary mode remains default. Never put token in portfolio links, browser scripts, logs or public docs. Use runtime env; do not assume loading a local .env after guard construction enables it.
- API binds 127.0.0.1:8083; DB internal and no published port. Dedicated empty demonstration DB; default Postgres image initialization user has elevated database privileges, not a demonstrated least-privilege application role. Review grants before hosted use. Authorized writes persist; no visitor-specific reset or per-visitor isolation. Dedicated ingress bridge permits possible outbound traffic from API.

## CI hygiene follow-up

Masked dynamically generated disposable test credentials before export to GITHUB_ENV in OPUS commit 85a9da6666b6386202b5c7eac1775b5259561977 and WindOps commit 734e2d73244b8a8b7c02edbbbaff36c25461e186. Earlier logs could contain ephemeral test values, not live host credentials. This does not erase historical logs. Confirm new exact-head CI before integration. No runtime configuration change in these commits.

## Shared-host review

| Project | Host loopback port | DB | Declared steady-state container memory cap |
|---|---|---|---:|
| DevFlow Hub | 8081 | PostgreSQL 18 | 1920 MiB (backend/db/web) |
| OPUS | 8082 | MySQL 8.4 | 1152 MiB (app/db; transient init additional 384 MiB if overlapping) |
| WindOps | 8083 | PostgreSQL 16 | 896 MiB (api/db) |

Combined steady-state caps 3968 MiB, almost all nominal 4 GiB EC2 RAM; additional host OS/Docker/TLS/build/initialization overhead not included. Caps are not measured usage or reservations. No simultaneous all-project capacity claim. Preserve distinct Compose project names, networks, secret directories and data volumes. Separate database engines and versions; never reuse DevFlow's existing 2 GiB PostgreSQL mount for other databases. OPUS/WindOps currently have named volumes without demonstrated physical quotas, log rotation/ingress hardening equivalent to DevFlow or host mount guards. Their credential environment variables are visible to trusted Docker administrators; restrict access.

Recommended policy: one active demo stack at a time, via manual approval, shared host lock, verified stopped peers and readiness, separate bounded storage and log limits, explicit expiry/ordered stop, independent watchdog and cost budget. This is a proposal, not implemented multi-project orchestration. Existing controller only supports DevFlow. Do not start a second project until the controller, mounts, monitoring and recovery are reviewed in a disposable rehearsal. No DNS, public ports, retained volume deletion, additional costs or live AWS changes authorized. Private access through authenticated tunnel/approved transport only.

## Professional evidence

OPUS: designed an opt-in Laravel catalogue-only demonstration, verified route authorization with MySQL integration and a reproducible Docker stack. WindOps: validated a NestJS REST API and PostgreSQL persistence, negative input tests and optional private bearer access using isolated Docker integration. Both remain development candidates, not live public demonstrations.
