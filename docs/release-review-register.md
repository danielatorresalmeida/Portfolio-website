# Candidate release review register

Snapshot: 2026-12-03. All 15 tracked pull requests were open, reported mergeable against their current bases, and had successful recorded CI runs at the listed head commits. This is a point-in-time record, not a release authorization or a claim that the changes are deployed. Adding this document itself advances Portfolio PR #8; its new head requires fresh CI. Recheck all heads, bases, required checks and reviews before approval.

| Pull request | Reviewed head | Current base | CI evidence | Scope |
|---|---|---|---|---|
| [DevFlow_Hub #53](https://github.com/danielatorresalmeida/DevFlow_Hub/pull/53) | `f6debda48cebf4e5cd0bb4a458a9ba0e18a5a6ca` | `main` | [46462511839](https://github.com/danielatorresalmeida/DevFlow_Hub/actions/runs/46462511839) | Security hardening |
| [DevFlow_Hub #60](https://github.com/danielatorresalmeida/DevFlow_Hub/pull/60) | `0b476e51fa13d6e1b33488509055e1078e128cae` | `codex/devflow-security-hardening` | [46469731901](https://github.com/danielatorresalmeida/DevFlow_Hub/actions/runs/46469731901) | Attachment metadata authorization |
| [DevFlow_Hub #61](https://github.com/danielatorresalmeida/DevFlow_Hub/pull/61) | `8902571817585377056e7e8e3d266c72f0304fd3` | `feature/attachment-metadata-authorization` | [46496933518](https://github.com/danielatorresalmeida/DevFlow_Hub/actions/runs/46496933518) | Workspace dashboard |
| [DevFlow_Hub #62](https://github.com/danielatorresalmeida/DevFlow_Hub/pull/62) | `df635b95b7b4df0f3bdc03b41e4ac36e49961e59` | `feature/workspace-dashboard` | [46519157016](https://github.com/danielatorresalmeida/DevFlow_Hub/actions/runs/46519157016) | Demo |
| [DevFlow_Hub #63](https://github.com/danielatorresalmeida/DevFlow_Hub/pull/63) | `622facbbb642c441ae779d2743ff8577eafb6d73` | `feature/public-demo` | [47100515612](https://github.com/danielatorresalmeida/DevFlow_Hub/actions/runs/47100515612) | Demo resource guards |
| [Portfolio-website #8](https://github.com/danielatorresalmeida/Portfolio-website/pull/8) | `e93ea94371beddddfcff9ae764db21025dc28c04` | `main` | [47206504596](https://github.com/danielatorresalmeida/Portfolio-website/actions/runs/47206504596) | Public artifact staging and candidate demo requests |
| [Portfolio-website #9](https://github.com/danielatorresalmeida/Portfolio-website/pull/9) | `8bdbcdad1293a9c3dea1a97694ef0ba60790af72` | `feature/immersive-portfolio` | [47222034616](https://github.com/danielatorresalmeida/Portfolio-website/actions/runs/47222034616) | Immersive mobile and accessibility |
| [Portfolio-website #10](https://github.com/danielatorresalmeida/Portfolio-website/pull/10) | `58adafbaf659c71b2785753d644ec9a67c79f8fb` | `feature/immersive-mobile-accessibility` | [47223123994](https://github.com/danielatorresalmeida/Portfolio-website/actions/runs/47223123994) | Dependency upgrade |
| [opus-laravel #2](https://github.com/danielatorresalmeida/opus-laravel/pull/2) | `292a1a4d2fa4a572e74c0780b6be3f1d76082bd6` | `main` | [47219888998](https://github.com/danielatorresalmeida/opus-laravel/actions/runs/47219888998) | Read-only catalogue and isolated Compose pilot |
| [WindOps_API_NestJS_Docker #3](https://github.com/danielatorresalmeida/WindOps_API_NestJS_Docker/pull/3) | `60fd2aac87c5f850c4f493937a0e9ebdb0bf44d9` | `main` | [47219893619](https://github.com/danielatorresalmeida/WindOps_API_NestJS_Docker/actions/runs/47219893619) | Private token gate and isolated Compose pilot |
| [gestor-tarefas-inteligente #1](https://github.com/danielatorresalmeida/gestor-tarefas-inteligente/pull/1) | `6632bce122a6814b40241a475d0a6d9dda1a8f78` | `main` | [47218785450](https://github.com/danielatorresalmeida/gestor-tarefas-inteligente/actions/runs/47218785450) | Local storage resilience |
| [Projeto_Final_C_Penguin_Fishing_Game #2](https://github.com/danielatorresalmeida/Projeto_Final_C_Penguin_Fishing_Game/pull/2) | `77d1403da15c412b2d927ac14fb992cb70928c04` | `main` | [47220234853](https://github.com/danielatorresalmeida/Projeto_Final_C_Penguin_Fishing_Game/actions/runs/47220234853) | Game logic and sanitizers |
| [To-Do-List-App #2](https://github.com/danielatorresalmeida/To-Do-List-App/pull/2) | `678f0b1be5269db91bd92409ae1de103af618aac` | `main` | [47221942445](https://github.com/danielatorresalmeida/To-Do-List-App/actions/runs/47221942445) | Calendar OAuth security |
| [api-qa-test-suite #2](https://github.com/danielatorresalmeida/api-qa-test-suite/pull/2) | `94bd09264254118d08bc6dfdc473512a122d79b2` | `main` | [47221091808](https://github.com/danielatorresalmeida/api-qa-test-suite/actions/runs/47221091808) | Offline HTTP client checks |
| [cesae-lisboa-grupo2 #19](https://github.com/danielatorresalmeida/cesae-lisboa-grupo2/pull/19) | `2919b3cd6a37ece8e119539c7f9523226857227d` | `main` | [47222645845](https://github.com/danielatorresalmeida/cesae-lisboa-grupo2/actions/runs/47222645845) | Academic group website accessibility |

## Integration sequence (proposal; no merges authorized)

1. DevFlow Hub: #53, then #60, #61, #62, #63. Each targets its predecessor branch. Review one PR at a time; preserve ancestry where practical, retarget the next PR to main after its predecessor is merged, recheck the diff and rerun required checks. Do not delete the base branch of a still-open dependent PR. A squash/rebase merge may require rebuilding or reconciling the remaining stack. CI success is not security sign-off or approval to expose the demo.
2. Portfolio: #8 targets main independently; #9 targets the existing immersive feature branch; #10 targets #9's head branch. Review #8 independently, but do not assume that its CI proves compatibility with immersive changes. Review #9 and #10 in order on the immersive stack, then prepare a combined release candidate targeting the updated main. The immersive base branch still requires its own review. A merge to main may trigger GitHub Pages deployment.
3. Before any immersive publication, explicitly review the public artifact allowlist. It currently excludes immersive/, journey/ and resume/data/. The immersive modules import shared resume data, and the reading page is an actual fallback. Add only the reviewed runtime files/routes in an approved integration candidate; verify local module imports as well as HTML references, both base paths, accessibility, mobile and no-WebGL fallback. Keep operational code, ledger data, tests and unapproved demos out. Reconcile workflow edits: the staged artifact check from #8 must be retained alongside Node 22/24 and the mandatory full audit from #10. Avoid blindly accepting either side of the workflow conflict.
4. Independently review Task Manager #1, Penguin #2 and API QA #2 (including [existing API report run](https://github.com/danielatorresalmeida/api-qa-test-suite/actions/runs/47221091815)). Static deployments may be triggered by main updates; confirm publication approval first.
5. OPUS #2 and WindOps #3: private Compose CI passed. Keep the existing academic behavior separate. Do not install on the shared EC2 until storage, lifecycle controls, resources, access and cost gates pass.
6. To-Do List #2: confirm exact registered callback URI, allowed frontend origins, deployed Firestore rules, frontend message-origin checks and emulator behavior before deploying the changed functions. The current successful checks use mocks; no Firebase deployment is evidenced.
7. Group Web Client #19: retain the academic scope, request group review and verify real mobile/keyboard behavior before merge. Static structural tests are not a full accessibility audit.

## Evidence usable in portfolio descriptions (candidate changes only)

- DevFlow Hub: stacked CI evidence for security, attachment authorization, dashboard, demo and resource guards; integration pending. The simulated AWS coordinator is not a live transport.
- OPUS: Laravel/MySQL catalogue permission tests and isolated Docker rehearsal in CI. Read-only mode, not public hosting.
- WindOps: real PostgreSQL-backed Compose checks and private shared-token gate tested in CI. No public authentication or individual visitor isolation.
- Task Manager: regression checks for damaged/unavailable browser storage; manual browser review pending.
- Penguin: C compilation, logic regression tests and sanitizers in CI.
- To-Do List: mocked OAuth security checks; deployed authorization, token storage and provider integration remain unverified.
- API QA: eight mocked offline client cases, separate existing API workflow.
- Web Client: offline structural accessibility checks across five pages; no claim of WCAG certification.
- Immersive portfolio: entry accessibility, link integrity, browser CI; actual mobile touch/WebGL experience still requires manual review.
- Dependency upgrade: [disposable candidate run](https://github.com/danielatorresalmeida/Portfolio-website/actions/runs/47222864604) recorded 59 passing tests across 15 files and zero advisories at that time; final Node 22/24 PR checks passed. Advisories change over time.

## Stop conditions

No merge, public deployment, resource creation, cost-bearing change or new cloud permission is implied by these checks. Review the exact release candidate, current branch protections, backups where relevant, and the [private AWS pilot runbook](private-aws-pilot-runbook.md). Keep actual account identities, private records, access tokens and credentials outside Git. This register is in a public repository and is deliberately limited to public repository evidence.
