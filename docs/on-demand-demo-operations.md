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

### Daily approval reservation policy (offline candidate)

The shared policy in [reservation-policy.mjs](../ops/approval/reservation-policy.mjs) reserves 20 minutes per approved request: 15 minutes for the proposed demo and 5 minutes for startup and shutdown. Its initial UTC-day allowance is 120 minutes (six reservations). Reservations crossing midnight UTC are rejected, except an exact midnight deadline. Only DevFlow is enabled. Opaque operator-generated 32-character lowercase hexadecimal request IDs are retained to reject replay, including across day boundaries. A failed or expired reservation is not automatically released: independent verification of EC2 stopped is required to close it. Closing does not refund any reserved minutes.

The policy is deliberately pure: it does not call AWS, store data, approve an email, measure actual runtime or stop an instance. A future trusted coordinator must atomically read, reserve and durably commit the ledger before issuing StartInstances; serialize all approvals and closure, keep records outside the public repository, use a trusted UTC clock, and reject missing/corrupt state. A visitor must never supply the ledger or the stop confirmation. Do not initialize a new empty ledger on every request. If the reservation deadline is exceeded or a boot fails, the external coordinator must verify safe cleanup and reconcile actual EC2 runtime. The host expiry timer and the planning allowance are not yet a hard daily spending or runtime cap. No extra services or AWS resources are provisioned by this change.

The regression suite covers budget exhaustion, day rollover, midnight boundaries, unknown projects, invalid ledgers, duplicate IDs, unresolved reservations and confirmation of instance stop. These are policy tests, not concurrent datastore or live AWS tests.

### Private local ledger (candidate)

[private-ledger.mjs](../ops/approval/private-ledger.mjs) adds explicit one-time initialization and local serialized reservation and closure transactions. It is intended for a single trusted operator on a persistent POSIX local filesystem outside the checkout, using a canonical absolute directory owned by the operator with mode 0700 and a regular single-link ledger file with mode 0600. It is not a browser module, cloud datastore or distributed lock. Do not store it in GitHub, GitHub Pages, an ephemeral runner/CloudShell location, shared sync folders or the EC2 being stopped. Use a persistent operator filesystem (e.g. a local Linux/WSL filesystem), not a Windows-mounted filesystem with incompatible permissions. No real ledger or approval IDs are committed. The initial storage location must be explicitly chosen and backed up privately.

Each transaction acquires an exclusive lock directory, reads and validates the ledger and writes through a uniquely named private temporary file, fsync, atomic rename and directory fsync. A reservation is returned only after durable write; records remain charged after closure. Normal use must never initialize a missing ledger. Missing/corrupt state, unsafe permissions, symlink files, a surviving lock or interrupted temporary file fail closed. No automatic stale-lock deletion: confirm no operator process is active, inspect the ledger and independently verify EC2 state before manually reconciling; preserve a private backup and never reset the budget to recover. The underlying filesystem and single-operator trust assumptions matter. Concurrent processes on that same filesystem are covered by the candidate tests; cross-machine coordination is not.

The API still requires a trusted clock, explicit operator authorization and actual independent EC2 stop verification. It has no web interface and performs no AWS operations; the offline CLI below provides operator-only access. It does not impose a real-time hard cap or stop an instance when the operator is offline. An independently enforced expiry, startup-failure cleanup and measured runtime reconciliation remain required before unattended automation.

### Offline operator CLI (candidate)

[demo-manager.mjs](../ops/approval/demo-manager.mjs) exposes the local ledger through explicit commands. It runs only in the trusted operator's POSIX terminal, with a persistent canonical private directory outside the checkout. The command-line tool contains no AWS write or email integration, and the website must never invoke it. A separate read-only status command is documented below. Choose and initialize the storage directory once, after reviewing permissions and backups. These examples use a placeholder path and are not an instruction to create a live ledger during review.

```sh
node ops/approval/demo-manager.mjs --help
node ops/approval/demo-manager.mjs --store /private/canonical/path init --confirm-new-store
node ops/approval/demo-manager.mjs --store /private/canonical/path status
node ops/approval/demo-manager.mjs new-id
node ops/approval/demo-manager.mjs --store /private/canonical/path reserve devflow REQUEST_ID --confirm-approved
node ops/approval/demo-manager.mjs --store /private/canonical/path close REQUEST_ID --verify-ec2-stopped
```

Generate one opaque ID per original approved request and retain the association privately, outside Git. Reuse that same ID on retries; new IDs for the same email are not detected as duplicates. Reserve only after operator review. A successful reserve records a time allowance, not an actual AWS start or readiness. Closure now requires a fresh read-only AWS query confirming the configured instance is stopped. Status reports today's UTC allowance, an outstanding reservation and whether its deadline is overdue, not live server state. No automatic release on expiry; reconcile manually. All rejected operations return a nonzero exit code. The tests use disposable local stores and a fixed test clock in child processes. No personal data, live reservations or AWS credentials are part of the repository.

Before public deployment, ensure the static site publishing process excludes operational tooling where practical and never contains any private ledger, credentials or applicant data. The code itself is not a secret. The remaining live coordinator must verify AWS state, enforce an external deadline, secure the maintenance guard and handle boot failure before a start action is enabled.

### Read-only AWS status adapter (candidate)

[aws-status.mjs](../ops/approval/aws-status.mjs) adds the `aws-status` command to the operator CLI. It requires a trusted local AWS CLI v2 installation, authenticated named profile, and independently verified account and instance identifiers. Configure `PORTFOLIO_AWS_ACCOUNT`, `PORTFOLIO_AWS_INSTANCE` and `PORTFOLIO_AWS_PROFILE` privately in the operator environment. Do not commit credentials, profile configuration or actual identifiers. The initial region is fixed to eu-north-1. The adapter verifies the STS identity before inspecting the EC2 reservation owner, instance ID and state; it queries SSM only for a running EC2 and checks the returned node identity. SSM Online is not application readiness. Unknown responses, invalid targets, CLI errors and timeouts are rejected. The adapter uses argument arrays, no shell interpolation, no configured custom service endpoints, no disabled TLS verification and no echoed raw AWS output or error text.

Use the reviewed, trusted CLI and configuration; local executable, environment and profile integrity are prerequisites. The minimum read operations are ec2:DescribeInstances and ssm:DescribeInstanceInformation, plus the STS identity call (which AWS documents as requiring no permissions). These are queries, not permission to start or stop instances, send SSM commands or edit IAM. A future least-privilege profile must be independently reviewed. A successful response is a point-in-time observation and does not guarantee current state, safe shutdown, or project readiness. The operator CLI now uses this query during reservation closure. The adapter has seven mocked regression cases and no live AWS connection has been attempted. No AWS resources or IAM permissions are created.

References:
- https://docs.aws.amazon.com/cli/latest/reference/sts/get-caller-identity.html
- https://docs.aws.amazon.com/cli/latest/reference/ec2/describe-instances.html
- https://docs.aws.amazon.com/cli/latest/reference/ssm/describe-instance-information.html

### AWS-verified reservation closure (candidate)

The operator CLI now requires `close REQUEST_ID --verify-ec2-stopped`. The previous manual confirmation flag is rejected. The ledger checks the outstanding request and queries the configured AWS target inside its exclusive local transaction; only a validated EC2 state of stopped permits closure. Failed queries or all other states preserve the reservation and its charge. The command does not stop or start EC2. Tests invoke a fake AWS executable with synthetic account and instance values; no AWS credentials or resources are used.

This is a point-in-time observation of the configured target, not a distributed lock. The private target configuration must be independently verified and remain unchanged; serializing all external start operations is still required before automated start is enabled. The ledger identity binding is described below. The pure offline policy remains testable; the private ledger no longer exposes an unverified closure operation. External administrative actions can still change instance state independently of the local lock. No live verification has been performed.

### Permanent target binding (candidate)

Ledger schema version 2 stores the verified AWS account, region and EC2 instance ID alongside reservation history. Initialization requires a valid target and a successful read-only AWS observation of that exact instance in stopped state. Every subsequent ledger operation requires matching account, region and instance identity; the profile name can change, but any actual AWS query must still validate the account and instance. A mismatch is rejected before any closure query or ledger mutation. The CLI no longer has a lower-level manual closure bypass; the pure policy function remains available for offline policy testing.

Version 1 ledgers are rejected without automatic conversion or reset. No live ledger has been installed in this project; if an older private ledger exists, preserve it and require a reviewed migration retaining its history. Do not initialize a replacement ledger merely to bypass a mismatch. The private store is not tamper-proof against its trusted filesystem owner; backups, controlled access and a single canonical ledger remain required. This binding does not serialize external AWS actions or establish a hard runtime cap. No live AWS call, IAM change, or instance start is performed by preparing these changes in GitHub.

### Start preflight and independent watchdog (candidate)

[start-preflight.mjs](../ops/approval/start-preflight.mjs) prepares a deterministic one-time EventBridge Scheduler request for an already-approved DevFlow reservation. The schedule targets only normal EC2 StopInstances for the bound instance, via a dedicated same-account execution role. It is scheduled at the UTC minute boundary at least two minutes before the reservation deadline; a new boot is rejected when less than 16 minutes remain before that scheduled stop. The actual demo may therefore be shorter than 15 minutes. The schedule uses no flexible window, no retries and retains its record for reconciliation. The policy does not enable live starts. A matching GetSchedule readback must confirm the expected schedule ARN, identity, exact execution time, enabled state, target and retry settings; the host must also be verified stopped, and other watchdogs must have been reconciled.

No Scheduler group, execution role, schedule, AWS write adapter or start command has been installed. Before enabling the actual start operation, a trusted coordinator must read the identity-bound ledger under its exclusive lock, verify and reconcile prior watchdogs, create and read back the current schedule, durably record a single-use start intent, and prevent replays. A stale schedule must not stop later maintenance or a different session. Do not start the host for unrelated work until the prior schedule and possible in-flight delivery have been reconciled. The EC2 must remain dedicated to the approved demo for the entire watchdog window. No forced stop, termination, arbitrary target or automatic retry is authorized.

EventBridge Scheduler operates with minute-level precision; a successfully created schedule does not prove that the target input is valid, the execution role works or a stop request will be delivered. Verify permissions, cost and free-plan availability, test a real watchdog with explicit approval, check the normal guest shutdown behavior and independently reconcile the final stopped state. The independent watchdog is a fallback, not a hard runtime or billing guarantee. Host-side graceful expiry and startup-failure cleanup remain necessary; do not activate unattended operation until both are validated. Tests use synthetic targets and simulated observations only.

References:
- https://docs.aws.amazon.com/scheduler/latest/UserGuide/managing-targets-universal.html
- https://docs.aws.amazon.com/scheduler/latest/UserGuide/schedule-types.html
- https://docs.aws.amazon.com/scheduler/latest/UserGuide/troubleshooting.html

### Single-use start intent (candidate)

The private ledger now records an optional startIntentAt timestamp on an approved reservation under its exclusive local transaction. The new recordStartIntentInStore operation requires a trusted observer and verifies the stopped instance, matching watchdog and reconciliation of prior schedules. It checks the clock again after observation and commits the intent durably before returning. A repeated request is rejected before observation, including from competing local processes. The reservation retains its full charge. Existing version 2 records without the new field remain readable; older software rejects records with the new field rather than ignoring an already-consumed intent.

There is deliberately no live observer, CLI start command, AWS write adapter or start permission in this change. A successful candidate intent explicitly returns liveStartEnabled: false. Once an intent is consumed, closure is blocked even if EC2 is observed stopped: a possible watchdog or in-flight start must be reconciled before the request can safely be closed. The candidate recovery transaction is described below; the live integration must establish real settlement evidence, keep the watchdog active until safe reconciliation, and serialize the actual single start attempt. Never delete or reset a consumed intent to retry a potentially issued start. A local lock does not serialize independent AWS administrators or prevent a trusted filesystem owner from tampering with records. Tests use disposable stores, simulated observations and competing child processes. No actual schedule, EC2 start or IAM change is made.

### Consumed-intent recovery (candidate)

The reconciliation transaction in the private ledger retains the consumed startIntentAt and records reconciledAt on successful closure. It requires the reservation deadline plus a conservative two-minute grace period, a fresh observation of the bound EC2 instance stopped, and independently established settlement of all outstanding start operations and watchdog deliveries. Time alone, an absent schedule, or the stopped state alone is insufficient. The reservation remains charged and its ID cannot be reused. Concurrent recovery attempts are serialized locally. If evidence is missing, the clock regresses, or the observer fails, the reservation remains open. Recovery never issues StartInstances, StopInstances or scheduler mutations.

The observer is an injected trusted dependency for offline tests only; the true/false settlement evidence is not yet a live AWS verification. A production adapter must establish quiescence through verified operation results and a reviewed reconciliation protocol, not operator-supplied flags. No new start may proceed while any old watchdog or potentially issued start remains unresolved, including a watchdog created before an intent was recorded. No CLI recovery action is exposed yet. The grace interval is a proposed safety margin, not an AWS delivery guarantee. The current local lock cannot serialize external administrators. Live activation remains disabled pending these integration and safety checks.

### Fixed AWS operations and response checks (candidate)

[aws-operations.mjs](../ops/approval/aws-operations.mjs) builds scoped AWS CLI argument arrays for the approved DevFlow pilot: list the dedicated watchdog group, create the deterministic one-time stop schedule, read it back, start the bound EC2 instance, send the fixed SSM document, and query its invocation. A successful command plan explicitly sets liveStartEnabled: false. The module does not execute commands, spawn a shell, resolve credentials or expose a new CLI action.

The SSM request requires a reviewed numeric document version and the SHA-256 document hash returned by AWS for that version; no caller-controlled shell parameters are accepted. The send response must match the instance, document version and opaque request ID. The invocation must match the accepted command ID, node, document and step, report Success with response code zero, and end with the exact PRIVATE_DEMO_READY line. This is evidence of a past private readiness check, not a public URL or a continuously healthy application. The EC2 start response and schedule create/readback are independently validated, but do not prove final readiness or watchdog delivery.

Before connecting a live write transport:
- Review scoped IAM roles and the existing AWS plan/quotas. Register the fixed SSM document with a reviewed version/hash only after authorization.
- Persist the preparation intent before creating any scheduler resource. The candidate preparation transaction below now journals this before invoking the observer; the actual AWS transport remains disabled. Do not execute the generated write commands directly or enable automatic closure while a possible watchdog exists.
- Reconcile all prior schedules and potentially in-flight calls, use one trusted coordinator, disable implicit retries on non-idempotent/ambiguous writes, and persist the accepted command identifier before treating a start as complete. Verify EC2 and SSM status within the reservation deadline.
- Test the independent shutdown and full private pilot with explicit operator approval before public exposure. The existing maintenance guard must be enforced inside the host controller lock.

Six new mocked tests cover the command allowlist, pinned document, expected schedule and instance identity, accepted command correlation and exact readiness marker. They perform no AWS API calls.

AWS references:
- https://docs.aws.amazon.com/cli/latest/reference/scheduler/create-schedule.html
- https://docs.aws.amazon.com/cli/latest/reference/scheduler/get-schedule.html
- https://docs.aws.amazon.com/cli/latest/reference/ec2/start-instances.html
- https://docs.aws.amazon.com/cli/latest/reference/ssm/send-command.html
- https://docs.aws.amazon.com/cli/latest/reference/ssm/get-command-invocation.html

### Scoped IAM policy plan (candidate)

[policy-plan.mjs](../ops/iam/policy-plan.mjs) generates four IAM documents from the privately configured target: a read-only identity policy, a candidate operator identity policy, a watchdog execution permissions policy and a watchdog execution role trust policy. It generates JSON only; there are no AWS API calls, role changes or real account identifiers in the repository.

The read-only policy grants regional EC2 and SSM status reads. The operator adds regional command invocation and schedule listing reads, inspection of the named SSM document, StartInstances on the exact bound EC2 ARN, SendCommand on the named document and bound instance, CreateSchedule/GetSchedule within the dedicated watchdog group and name prefix, and PassRole for the one watchdog role with iam:PassedToService limited to scheduler.amazonaws.com. The watchdog role grants only StopInstances on that bound EC2. Its trust policy limits assumption to the Scheduler service with the exact source account and schedule-group ARN. The operator cannot create roles, change documents, open SSM sessions, update/delete schedules, start other instances or terminate instances through these grants.

Important limitations: some list/read APIs require Resource "*", so the AWS region condition does not prevent reading other resources in that region. IAM does not enforce the private reservation budget, per-request schedule deadline, SSM hash/version pin, or normal-stop parameters merely through these grants. The schedule-name prefix permits multiple schedules within that namespace; trusted coordinator code must enforce uniqueness and reconciliation. The watchdog role itself can stop the designated instance, including if invoked with undesirable stop parameters. It is not a general-purpose role. No operator trust policy has been invented: choose a dedicated trusted identity, short-lived authentication and review effective permissions including other attached policies, permission boundaries and organizational controls. Do not attach this policy to a visitor, broad administrator profile or the EC2 instance role. A candidate policy is not proof of effective least privilege.

Do not provision or attach these policies yet. A separate administrator must review and create the dedicated group, roles and fixed SSM document only after approval. Keep the start grant disabled until durable preparation-before-scheduling, dispatch journaling, recovery and independent stop validation are complete. Test actual allowed and denied API operations safely using the dedicated identity, including other-instance and other-document denial, and review AWS IAM Access Analyzer findings. Scheduler cleanup and independent operation-settlement evidence are not implemented; schedule deletion/update are deliberately not granted to the candidate operator. Review any later cleanup permission separately. Six offline tests verify policy structure and scope, not AWS authorization semantics or account-plan eligibility.

AWS authorization references:
- https://docs.aws.amazon.com/service-authorization/latest/reference/list_scheduler.html
- https://docs.aws.amazon.com/service-authorization/latest/reference/list_ssm.html
- https://docs.aws.amazon.com/service-authorization/latest/reference/list_ec2.html
- https://docs.aws.amazon.com/scheduler/latest/UserGuide/cross-service-confused-deputy-prevention.html

### Durable preparation before watchdog creation (candidate)

The start-intent transaction first validates the bound reservation and time window, then durably writes a preparationAt marker before invoking the trusted watchdog observer. A failed, ambiguous or interrupted observer leaves the preparation marker in place, even when no startIntentAt was recorded. Retrying the same preparation or using ordinary verified closure is blocked. The existing reconciliation transaction handles both partial preparation and consumed start intents after the grace period, with independent settlement evidence. History, budget and request IDs are preserved. No new schema version is needed for existing records; older software rejects the new field rather than ignoring it.

Tests cover the persisted marker visible before the observer runs, observer failure, insufficient remaining time, clock regression, concurrent attempts and recovery from partial preparation. The observer remains injected and simulated; this is not yet a live AWS write path. The next coordinator must journal each dispatch attempt before its external write, persist accepted SSM command IDs, verify actual settlement and maintain the watchdog throughout uncertainty. An externally executed command or schedule outside this coordinator is not protected by the local ledger. Do not clear the preparation marker to retry. No resources or IAM changes have been applied.

### Integrated pilot simulation (candidate)

The local ledger now contains an integrated runDemoSimulationInStore transaction. It requires explicitly injected simulation transport and clock, not a real AWS executable or an operator CLI action. The transaction verifies an empty watchdog listing and stopped target, persists preparation, verifies the simulated schedule creation and readback, persists EC2 dispatch intent before the simulated start request, waits through bounded simulated status observations, persists SSM dispatch intent before the simulated send, records the accepted command ID, and validates the invocation readiness marker. The fixed document version and hash are required. The journal preserves preparationAt, startIntentAt, ec2DispatchAt, ssmDispatchAt, commandId and privateReadyAt when applicable. Writes are never automatically retried; uncertain outcomes require recovery. Existing records remain readable. The full reservation remains charged.

Nine simulated integration cases check success, stale schedules, ambiguous watchdog creation, mismatched watchdog readback, ambiguous EC2 start, unavailable SSM, ambiguous SSM dispatch, missing readiness and absent simulation dependency. The simulation requires an empty watchdog group for the first pilot, not automatic cleanup. The polling loops are bounded test loops, not real-time AWS waiting or a production transport. A later live implementation must use reviewed real-time polling deadlines, fresh state and schedule verification, a fully verified document pin, dedicated IAM permissions and tested independent stop and settlement evidence. A successful simulated readiness result explicitly sets liveStartEnabled: false. This branch has not created or changed any AWS resource.

## First private AWS pilot

Follow the [gated pilot runbook](private-aws-pilot-runbook.md) for read-only preflight, explicitly approved private host maintenance, independent watchdog rehearsal and final end-to-end acceptance. Stop at any failed gate. The simulated coordinator is not a live transport and must not be connected directly to the AWS CLI.

## Public artifact boundary

The proposed GitHub Pages workflow stages a new directory outside the checkout using scripts/stage-public-site.mjs. Only tracked files within the reviewed public root files and static route/asset prefixes are copied; operational code, documentation, tests, draft demos and untracked files are excluded. Symlinked public assets are rejected. The staged HTML is versioned and local links/assets are checked before upload. Pull request CI builds and validates the same staging layout without deploying. Review the allowlist if another intentional public route or file type is needed; do not broaden it to the whole repository. The unlinked draft demos route remains excluded until explicit publication approval.

This boundary reduces what is uploaded to Pages, but does not make a public GitHub repository private or guarantee detection of sensitive data accidentally committed to an approved asset path. Actual credentials, ledgers and account-specific configuration must remain outside Git. Existing public repository contents remain visible. Review the staged site's complete routes and assets before merge; no deployment has been triggered by the draft PR.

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
