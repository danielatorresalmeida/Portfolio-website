// Read-only AWS CLI adapter for a trusted local operator. No cloud writes.
import { execFileSync } from 'node:child_process';
const deny = reason => ({ allowed: false, reason });
const STATES = new Set(['pending', 'running', 'stopping', 'stopped', 'shutting-down', 'terminated']);
const PINGS = new Set(['Online', 'ConnectionLost', 'Inactive']);
const matches = (value, re) => typeof value === 'string' && re.test(value);

export function validTarget(t) {
  return t && matches(t.account, /^\d{12}$/) &&
    matches(t.instance, /^i-(?:[a-f0-9]{8}|[a-f0-9]{17})$/) &&
    t.region === 'eu-north-1' &&
    matches(t.profile, /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/);
}

function awsRead(args) {
  // Trusted installation, configuration, PATH and credentials are prerequisites.
  // Ignore environment/configured custom endpoints; never disable TLS verification.
  return JSON.parse(execFileSync('aws', args, {
    encoding: 'utf8', timeout: 45_000, maxBuffer: 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, AWS_IGNORE_CONFIGURED_ENDPOINT_URLS: 'true', AWS_PAGER: '', AWS_MAX_ATTEMPTS: '2' },
  }));
}

export function inspectAws(target, read = awsRead) {
  if (!validTarget(target)) return deny('invalid-aws-target');
  const common = ['--profile', target.profile, '--region', target.region,
    '--output', 'json', '--no-cli-pager', '--no-cli-auto-prompt',
    '--cli-connect-timeout', '5', '--cli-read-timeout', '15'];
  const call = (service, operation, args = []) => read([service, operation, ...args, ...common]);
  try {
    const identity = call('sts', 'get-caller-identity');
    if (identity?.Account !== target.account ||
        typeof identity.Arn !== 'string' ||
        !identity.Arn.startsWith('arn:aws:') ||
        identity.Arn.split(':')[4] !== target.account)
      return deny('unexpected-aws-account');
    const ec2 = call('ec2', 'describe-instances', ['--instance-ids', target.instance]);
    if (!Array.isArray(ec2?.Reservations) || ec2.Reservations.length !== 1)
      return deny('unexpected-ec2-response');
    const reservation = ec2.Reservations[0];
    if (reservation?.OwnerId !== target.account ||
        !Array.isArray(reservation.Instances) || reservation.Instances.length !== 1)
      return deny('unexpected-ec2-response');
    const instance = reservation.Instances[0];
    if (instance?.InstanceId !== target.instance || !STATES.has(instance.State?.Name))
      return deny('unexpected-ec2-response');
    const state = instance.State.Name;
    // A stopped host can have stale SSM information. Do not query or imply readiness.
    if (state !== 'running') return { allowed: true, ec2State: state, ssmStatus: 'not-checked', ssmOnline: false };
    const ssm = call('ssm', 'describe-instance-information',
      ['--filters', 'Key=InstanceIds,Values=' + target.instance]);
    const nodes = ssm?.InstanceInformationList;
    if (!Array.isArray(nodes) || nodes.length > 1 || ssm.NextToken)
      return deny('unexpected-ssm-response');
    if (nodes.length === 0)
      return { allowed: true, ec2State: state, ssmStatus: 'not-listed', ssmOnline: false };
    if (nodes[0]?.InstanceId !== target.instance || !PINGS.has(nodes[0].PingStatus))
      return deny('unexpected-ssm-response');
    const ping = nodes[0].PingStatus;
    return { allowed: true, ec2State: state, ssmStatus: ping, ssmOnline: ping === 'Online' };
  } catch {
    // Do not echo CLI stderr, AWS identifiers, credentials or partial responses.
    return deny('aws-query-failed');
  }
}
