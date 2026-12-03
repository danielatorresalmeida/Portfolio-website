# On-demand portfolio demonstrations — draft operating plan
Updated 3 December 2026.

## Status and scope

The owner confirmed EC2 stopped after the scheduled idle check on 3 December. Earlier host-side checks verified closed-mode DevFlow startup after EC2 stop/start, both persistent storage mounts, SSM Run Command, manual container stop, a 60-second expiry test, and the monitor skipping intentional inactivity. Recovery scripts were tested with mock Docker commands. The reusable 15-minute timer was scheduled; its complete automatic expiry followed by host stop has not yet been demonstrated in one uninterrupted run. The maintenance service returned an unexpected recorded ExecMainStatus=0 rather than 10; investigate its journal before enabling unattended use. Do not start the host just to review this draft.

## Phase 1 — manual email requests

`demos/index.html` is an unlinked, noindex bilingual prototype. A visitor opens an unsent email addressed to the existing public professional contact. Nothing is sent by the site itself; no form backend, cloud credentials, tracking, automatic provisioning, availability claim or AWS calls exist. Requests are invitations to arrange a demonstration, not promises of immediate access. Use a private mailbox for coordination; don't publish applicant details, approval tokens or email contents in GitHub issues. Static projects stay on their existing hosting.

| Project | Initial mode |
|---|---|
| DevFlow Hub | Private closed-mode staging validated; public demo pending |
| OPUS | Public case study; dynamic application deployment pending |
| WindOps API | Deployment review pending |
| Other projects | Audit individually before adding; don't expose paused/private projects |
| Static frontends | Existing hosting; no EC2 start required |

## Phase 2 — authenticated operator workflow

Use an authenticated AWS operator to approve a specific allowlisted project. Start EC2 only if needed; verify SSM and storage before invoking the fixed portfolio controller. Do not expose arbitrary shell execution or IAM credentials to the browser. Confirm controller health and timer scheduling; if any stage fails, investigate and arrange safe cleanup. The present host controller and local timers are not yet a full durable request queue or spending cap. Maintenance should remain on during administrative work and must be cleared deliberately for a demo. After any failed request, do not assume the timer has started; verify or stop manually. Do not automatically start every project at boot.

### Restricted approval command (candidate)

The manual email approval flow uses the fixed, parameter-free command document [PortfolioStartDevFlowDemo.json](../ops/ssm/PortfolioStartDevFlowDemo.json). A trusted operator approves a request privately, identifies the project and confirms the requested time before powering on EC2. Do not copy email bodies into shell commands or logs. For this pilot, only DevFlow is registered in the candidate. The document requires Linux, the demo controller, no maintenance marker, a running Docker service and correct persistent mounts; it rejects a demo that is already active. The controller starts the fixed project; both expiry and host-idle timers must be active before PRIVATE_DEMO_READY is printed. This is not a public URL or a promise of availability.

After the remaining safety gates are met, an AWS administrator can register the reviewed JSON as a Command document in the correct region and restrict an operator role's ssm:SendCommand permission to that exact document and the existing target instance. The role must not have permission to change documents, pass arbitrary shell parameters or run other documents (including AWS-RunShellScript). Pin the approved document version when invoking it. Start EC2 using authenticated operator credentials only after explicitly approving the request and checking the daily budget; verify the instance status and SSM Online before sending the command. Do not clear maintenance automatically. Query the command invocation; only a terminal Success with code 0 and the readiness marker may be treated as private readiness. Check the scheduled deadline as well. If it fails, do not blindly retry, stop other users' work or assume host auto-stop is armed; an operator must verify and safely stop an idle host. A separate boot-failure timeout and durable approval/budget enforcement remain prerequisites for unattended automation.

The document preflight is not atomic with the host's maintenance toggle: the existing controller must enforce this guard inside its shared lock before unattended use. Do not start the host or register the document merely to run offline tests. The new Vitest regression file validates the document structure and fixed command ordering; actual AWS registration, IAM policy enforcement, shell failure behavior and full lifecycle require separate validation. No AWS document, role or endpoint has been created.

## Phase 3 — publication gates

- Version the exact installed host scripts and systemd units after verifying them on the host; do not commit secrets, account identifiers or request records.
- Resolve maintenance exit-status discrepancy and run a complete approved request, readiness, expiry, automatic EC2 stop test; verify protection from other running containers, locks, stale requests and controller failure.
- Enforce a persistent, measured daily runtime cap and a boot-failure timeout independent of the host. A budget alert alone is not a hard cap. Review account plan, region, quotas and costs before creating external services.
- Review restricted SSM document, least-privilege operator role, authenticated authorization and request deduplication before enabling automatic control. Keep public requests separate from privileged actions. Do not add a public endpoint that accepts arbitrary commands.
- Validate a stable public hostname, TLS, guest authentication, isolated disposable data, resource limits, abuse protection and independent outage detection. Never publish a private localhost URL or use the internal rehearsal CA for public access.
- Add a bilingual waiting/status experience only when it has a reliable state source. Confirm requests and readiness manually until then.
- Test accessibility, keyboard navigation, mail client fallback, bilingual content and both deployed base paths. Review the existing immersive portfolio branch before linking the page; no merges or publishing without approval.
- Review AWS free-plan expiry and remaining credits; EBS remains billable while stopped. Do not upgrade or provision paid resources without explicit consent.

No AWS configuration, DNS, production deployment or account plan change is made by this branch.
