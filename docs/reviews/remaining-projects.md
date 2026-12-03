# Remaining project reviews — 2026-12-03

This completes the first scoped review round for all 15 tracked PRs. It is not independent GitHub review approval, permission to merge, a complete security audit or permission to deploy. Review exact heads and current bases again before integration. No production service or AWS resource was changed.

## Independent projects

| Project | PR | Reviewed head | CI evidence | Scope |
|---|---|---|---|---|
| Task Manager | [#1](https://github.com/danielatorresalmeida/gestor-tarefas-inteligente/pull/1) | 6632bce122a6814b40241a475d0a6d9dda1a8f78 | [47218785450](https://github.com/danielatorresalmeida/gestor-tarefas-inteligente/actions/runs/47218785450) | 5 storage contract tests passed |
| Penguin Fishing Game | [#2](https://github.com/danielatorresalmeida/Projeto_Final_C_Penguin_Fishing_Game/pull/2) | 77d1403da15c412b2d927ac14fb992cb70928c04 | [47220234853](https://github.com/danielatorresalmeida/Projeto_Final_C_Penguin_Fishing_Game/actions/runs/47220234853) | C11 build and headless logic harness with ASan/UBSan passed |
| API QA Test Suite | [#2](https://github.com/danielatorresalmeida/api-qa-test-suite/pull/2) | 94bd09264254118d08bc6dfdc473512a122d79b2 | [offline 47221091808](https://github.com/danielatorresalmeida/api-qa-test-suite/actions/runs/47221091808), [live 47221091815](https://github.com/danielatorresalmeida/api-qa-test-suite/actions/runs/47221091815) | 8 mocked checks and 5 live cases passed |
| To-Do List App | [#2](https://github.com/danielatorresalmeida/To-Do-List-App/pull/2) | 678f0b1be5269db91bd92409ae1de103af618aac | [47221942445](https://github.com/danielatorresalmeida/To-Do-List-App/actions/runs/47221942445) | 7 OAuth helper tests and syntax checks passed |
| Group Web Client | [#19](https://github.com/danielatorresalmeida/cesae-lisboa-grupo2/pull/19) | 2919b3cd6a37ece8e119539c7f9523226857227d | [47222645845](https://github.com/danielatorresalmeida/cesae-lisboa-grupo2/actions/runs/47222645845) | 2 static test methods across 5 pages passed |

### Task Manager

Storage helper validates ID, title, completion flag and date shape, accepts legacy creation date omission, rejects duplicate IDs, catches reads/writes, and does not replace malformed stored data with an empty list. UI locks further changes on storage failure and displays a warning. A failed in-memory change is not guaranteed saved; reload may lose it. Date regex checks syntax rather than calendar validity. Rechecking stored validity is not a cross-tab conflict detector: concurrent valid edits can still overwrite each other. Browser storage/session username is not secure authentication or cloud backup. Real browser and quota/storage-disabled UI review remain pending. No migration or destructive recovery authorized.

### Penguin Fishing Game

Logic harness exercises nine mode choices, hook geometry in all directions, scoring across 18 mode/player/color combinations, collisions, boundaries, rotation and timed/practice behavior. Compiles with C11 warnings as errors and address/undefined-behavior sanitizers. Actual game logic is unchanged. Fixed random seed and isolated ticks reduce nondeterminism, but use of wall clock means a tick crossing a second boundary is not a fully controlled-clock test. Does not verify ncurses rendering, audio or Windows runtime. Review before merging the academic repository.

### API QA Test Suite

All five HTTP methods explicitly disable automatic redirects; tests mock the request transport and check headers, timeout parameter, payload/query propagation, configuration overrides, missing credentials, redirect response and timeout error. This prevents automatic redirect forwarding by this client; it does not validate trust of an operator-supplied base URL or provide a total wall-clock deadline. Live report separately passed five ReqRes tests. Review report contents and publication trigger before merging; no real API secret in source or public artifacts. Offline tests do not establish live service availability.

### To-Do List App

One-time OAuth state is consumed transactionally before exchange; malformed, expired or future states are rejected, and helper tests serialize simulated transactions. Callback HTML escapes special characters, redirect configuration is explicit, allowed origins exact, postMessage has configured targets, and upstream calls have timeouts and redirect rejection. This is not a real Firebase emulator transaction test or a completed Google authorization. Actual Firestore rules are not in the repository's firebase.json configuration; do not assume deployed collections are protected. Confirm deployed rules deny all client access to calendarAuthStates and calendarTokens, inspect overlapping wildcard rules, preserve user data paths and test via emulator before changing rules. Exact registered OAuth callback and trusted frontend origins required before deployment; verify receiver checks event.origin and event.source. Repository search did not locate the popup listener, so that boundary remains unverified. Review functions runtime (manifest Node 18), supported SDK/configuration migration, token revocation/lifecycle and scopes against current provider documentation before release. No Firebase or Google Cloud changes made. Do not deploy incompatible configuration.

### Group Web Client

Static checks verify pt-PT, skip link first, a single focusable destination and h1, named primary navigation, exactly one correct current-page link, alt attribute presence and noopener. CSS makes skip link visible on focus. Static checks do not prove alt text quality, keyboard behavior, contrast or screen-reader usability. Group approval needed before changing published academic work. Preserve original demo-only login and filters; no scope expansion.

## Portfolio stack

| PR | Reviewed head | CI evidence |
|---|---|---|
| [#8](https://github.com/danielatorresalmeida/Portfolio-website/pull/8) | 597d7f99858fd67e213207aba05b8f0f6ad79eb5 | [47227732981](https://github.com/danielatorresalmeida/Portfolio-website/actions/runs/47227732981) |
| [#9](https://github.com/danielatorresalmeida/Portfolio-website/pull/9) | 8bdbcdad1293a9c3dea1a97694ef0ba60790af72 | [47222034616](https://github.com/danielatorresalmeida/Portfolio-website/actions/runs/47222034616) |
| [#10](https://github.com/danielatorresalmeida/Portfolio-website/pull/10) | 58adafbaf659c71b2785753d644ec9a67c79f8fb | [47223123994](https://github.com/danielatorresalmeida/Portfolio-website/actions/runs/47223123994) |

#8: stage-public-site copies only reviewed tracked paths, rejects suspicious paths/symlinks and validates links/assets in the separate artifact. Not a comprehensive secret scanner; public Git repository files are still public regardless of Pages exclusion. Draft request route remains excluded; CLI reserves DevFlow only, read-only AWS inspection and simulated operation logic, not a live starter. Real independent watchdog creation/readback, command settlement, timeout recovery, multi-project locking and storage gates still needed. Do not configure cloud roles, start instance, enable automatic public access or publish without authorization.

Deployment follow-up: commit d527953075227e9e236455490657d1fb2b4ca717 requires a successful workflow_run from a push to this repository's main, verifies checkout SHA and current main before staging and rechecks main before deploy, uses Node 24. Source-contract tests at eadcae845dddebc5c3d3c6ede44603a3ed807b03. These tests are not a real Pages deployment test; the latest head must pass CI. No atomic guarantee against main changing after the last check; normal concurrency remains. Review actual environment protection before any publication.

#9: fallback reading route and six real static chapter anchors, bilingual landmark labels, larger touch controls and multitouch safeguards. Contract tests and axe entry passed. Static no-script fallback is in English unless JS translates; real touch/WebGL interaction, keyboard and translation quality still require manual review.

#10: exact audited Vitest 4.1.12 lockfile, Node 22/24 CI, full npm audit threshold moderate. Candidate had 59 tests and zero findings; regular pipeline passed. Audit is point-in-time. Combine full audit and staged artifact validation rather than overriding one workflow with the other.

The [disposable integration run 47224516546](https://github.com/danielatorresalmeida/Portfolio-website/actions/runs/47224516546) tested earlier pinned #8/#10 code with explicit 14-file immersive runtime allowlist, 146 passing tests, 92 public files, 15 validated HTML pages, both viewport widths and root/project paths. It did not publish or create a release merge. Since then #8 received review notes and deployment gate changes; rerun integration on final intended revision before release. Do not claim real custom-domain connectivity or 3D gesture verification.

## Updated pilot evidence

The follow-up secret-masking commits on OPUS ([85a9da6 / run 47227608759](https://github.com/danielatorresalmeida/opus-laravel/actions/runs/47227608759)) and WindOps ([734e2d7 / run 47227616296](https://github.com/danielatorresalmeida/WindOps_API_NestJS_Docker/actions/runs/47227616296)) passed their full CI. Previous scope and host gates remain. No actual AWS or Firebase operations performed.

## Decision boundary

Complete the review sequence, then seek explicit approval for each merge, especially any automatic Pages/report publication. Prefer independent PRs first if side effects are understood. DevFlow stacked PRs #53 -> #60 -> #61 -> #62 -> #63 require independent approval, correct ancestry and new CI after retargeting. Portfolio #9/#10 build on the immersive branch; integrate with #8 only after final joint rehearsal. Group work requires group review. Cloud and Firebase release configuration, real device review, paid resources, external deployment and destructive data actions remain owner-controlled gates.
