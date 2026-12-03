# DevFlow Hub — first private AWS pilot

Status: candidate runbook. No AWS write or deployment is authorized by this file.
Use the reviewed PR head, not an arbitrary checkout. The simulated coordinator
is not a live coordinator. Do not connect its injected transport to the AWS CLI.

## Gate A — review while the instance stays stopped

- Confirm the exact PR head passed all CI jobs; review the operational diff.
- Review the AWS account plan, remaining credits, expiry, regional service
  availability and pricing for EC2, EBS, public IPv4, Scheduler and any monitoring.
  A stopped EC2 still has storage costs. No paid-plan upgrade or new resource
  without explicit approval.
- Independently confirm the expected account, region eu-north-1, instance ID,
  stopped state, termination protection and instance-initiated shutdown behavior.
  Keep actual identifiers and credentials out of Git and public artifacts.
- Choose one persistent private operator POSIX environment. Do not use the EC2
  being stopped, an ephemeral CI runner, a shared sync folder or a public host
  as the approval ledger. Use an owned mode-0700 directory outside the checkout.
- Review the four candidate IAM policies from ops/iam/policy-plan.mjs, separate
  operator and Scheduler identities, and review effective grants and trust.
  Keep write grants disabled. Use short-lived authentication; no access keys in Git.

Read-only queries for the administrator (AWS CLI v2; configure the existing
authenticated profile and expected instance privately first):

```sh
aws sts get-caller-identity --profile "$PORTFOLIO_AWS_PROFILE" --no-cli-pager
node ops/approval/demo-manager.mjs aws-status
aws ec2 describe-instance-attribute --region eu-north-1 --profile "$PORTFOLIO_AWS_PROFILE" --instance-id "$PORTFOLIO_AWS_INSTANCE" --attribute instanceInitiatedShutdownBehavior --no-cli-pager
aws ec2 describe-instance-attribute --region eu-north-1 --profile "$PORTFOLIO_AWS_PROFILE" --instance-id "$PORTFOLIO_AWS_INSTANCE" --attribute disableApiTermination --no-cli-pager
```

Set PORTFOLIO_AWS_ACCOUNT as well for the Demo Manager. Confirm the profile and
target before any query; do not share raw identity output publicly. Stop if
any check fails. No live reservation needs to be initialized at this stage.

## Gate B — explicit approval for a private maintenance rehearsal

This gate requires a separate authorized manual EC2 boot. No public ingress,
DNS, public TLS, new instance, destructive storage action or credential change.

- Use the existing SSM administration route. Verify storage mappings and
  Docker preconditions before touching the demo. Check both mounts refer to
  the same pgdata directory. Never use compose down -v.
- Capture the installed systemd units and scripts without secrets for review.
  Confirm maintenance mode and controller locking, including checking the
  maintenance marker inside the start lock; resolve any discrepancies.
- Verify all three demo containers initially stopped, restart policy disabled,
  demo service inactive, monitoring/storage protections intact and no
  unexpected running containers. The web service stays on loopback.
- Reconcile any previous watchdogs before starting maintenance. No old
  schedule may unexpectedly stop this instance during maintenance.
- Verify graceful application stop, idle shutdown and failed-start handling.
  Have the authorized administrator ready to stop the correct EC2 normally
  if the local protection fails. Do not force stop or terminate.

Record the observed results and stop the instance after the rehearsal.

## Gate C — independent stop mechanism rehearsal (separate approval)

Review the current AWS free-plan availability and cost before creating the
dedicated Scheduler group or execution role. Use the reviewed candidate policy
for the exact instance. No blanket admin or arbitrary SSM shell permissions
for the demo operator. Register the fixed SSM document only after review;
capture its numeric version and AWS-reported SHA-256 hash privately.

Test a one-time stop request on the designated private instance while no
project or unrelated workload is active. Verify both the expected schedule
readback and actual AWS delivery/normal instance stop. A successful schedule
creation alone is not delivery evidence. Observe the final stopped state
through a separate read-only query. Reconcile retained schedule and any
in-flight delivery before another boot; schedule deletion or elapsed time
alone is not proof of settlement. If any protection is uncertain, halt and
use the authorized administrator's normal stop/reconciliation procedure.

## Gate D — remaining software blockers before unattended operation

- Replace simulated polling with reviewed bounded real-time observations;
  revalidate the watchdog and target immediately before dispatch.
- Wire a trusted transport with no implicit retry of uncertain writes.
  Journal each write before dispatch and preserve accepted command identifiers.
- Establish real settlement evidence for starts, SSM commands and watchdogs;
  no caller-supplied booleans. Review the cleanup permission separately.
- Measure and reconcile actual running time independently of reservation
  accounting. The proposed 120-minute daily allowance is not a hard cap.
- Confirm the host-side failure recovery and maintenance guard are installed.
- Verify the static publishing process excludes private configuration and
  ledger data. Do not publish readiness or a localhost URL to visitors.

## Gate E — end-to-end acceptance (only after B–D)

One explicitly approved DevFlow request. Persist the preparation before
scheduling; validate a single-use intent before EC2 dispatch. Verify the
fixed document invocation and private application health. Test expiry,
graceful container shutdown and independent EC2 stop. Confirm stopped,
preserve history, reconcile the watchdog and verify budget accounting.
On ambiguous outcomes block new requests until reconciled; do not retry an
uncertain start. No public demo until the pilot has passed and its data
isolation, guest access, HTTPS, abuse protections and costs are reviewed.

## Evidence record (private, outside Git)

Record reviewed commit, CI run, approval, UTC timestamps, operator identity,
bound target, schedule ARN, document version/hash, command ID, observed
states, shutdown result, actual running time and unresolved issues. Never
include credentials or personal visitor data in public issue comments.
A failed gate means stop, document the blocker and keep public access closed.
