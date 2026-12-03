// Fixed AWS CLI request builders and response checks for the DevFlow pilot.
// NO live transport, shell execution, AWS credentials or CLI integration.
// A trusted coordinator must use fresh observations and durable transactions.
import { validTarget } from './aws-status.mjs';
import { planStart, verifyWatchdog } from './start-preflight.mjs';

const DOCUMENT = 'PortfolioStartDevFlowDemo';
const STEP = 'startDevFlow';
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const deny = reason => ({ allowed: false, reason });
const validPin = pin => typeof pin?.version === 'string' && /^[1-9][0-9]*$/.test(pin.version) &&
  typeof pin.hash === 'string' && /^[a-f0-9]{64}$/.test(pin.hash);
const common = t => ['--profile', t.profile, '--region', t.region, '--output', 'json',
  '--no-cli-pager', '--no-cli-auto-prompt', '--cli-connect-timeout', '5', '--cli-read-timeout', '15'];
const command = (t, service, op, args) => [service, op, ...args, ...common(t)];

// Commands are argument arrays, not shell strings. Never run these merely
// because a plan exists; the live start coordinator is not implemented.
export function buildAwsStartCommands({ records, id, now, target, documentPin } = {}) {
  if (!validTarget(target)) return deny('invalid-aws-target');
  if (!validPin(documentPin)) return deny('invalid-document-pin');
  const plan = planStart({ records, id, now, target });
  if (!plan.allowed) return plan;
  const make = (service, op, args) => command(target, service, op, args);
  return {
    allowed: true, liveStartEnabled: false, plan,
    commands: {
      listWatchdogs: make('scheduler', 'list-schedules', ['--group-name', plan.schedule.GroupName]),
      createWatchdog: make('scheduler', 'create-schedule', ['--cli-input-json', JSON.stringify(plan.schedule)]),
      getWatchdog: make('scheduler', 'get-schedule', ['--group-name', plan.schedule.GroupName, '--name', plan.schedule.Name]),
      startInstance: make('ec2', 'start-instances', ['--instance-ids', target.instance]),
      sendDemoCommand: make('ssm', 'send-command', [
        '--document-name', DOCUMENT, '--document-version', documentPin.version,
        '--document-hash', documentPin.hash, '--document-hash-type', 'Sha256',
        '--instance-ids', target.instance, '--timeout-seconds', '60',
        '--comment', 'portfolio-demo-' + id,
      ]),
    },
  };
}

export function buildInvocationQuery({ target, commandId } = {}) {
  if (!validTarget(target) || typeof commandId !== 'string' || !UUID.test(commandId))
    return deny('invalid-command-query');
  return { allowed: true, args: command(target, 'ssm', 'get-command-invocation',
    ['--command-id', commandId, '--instance-id', target.instance, '--plugin-name', STEP]) };
}

export function verifyCreatedWatchdog(plan, created, observed) {
  return plan?.allowed === true && created?.ScheduleArn === plan.expectedArn &&
    verifyWatchdog(plan, observed);
}

export function verifyStartResponse(target, response) {
  if (!validTarget(target)) return false;
  const items = response?.StartingInstances;
  return Array.isArray(items) && items.length === 1 &&
    items[0]?.InstanceId === target.instance &&
    items[0].PreviousState?.Name === 'stopped' &&
    ['pending', 'running'].includes(items[0].CurrentState?.Name);
}

// A valid send response only identifies an accepted command, not readiness.
export function verifySentCommand({ target, documentPin, requestId, response } = {}) {
  if (!validTarget(target) || !validPin(documentPin) ||
      typeof requestId !== 'string' || !/^[a-f0-9]{32}$/.test(requestId))
    return deny('invalid-command-context');
  const c = response?.Command;
  if (!c || typeof c.CommandId !== 'string' || !UUID.test(c.CommandId) ||
      c.DocumentName !== DOCUMENT || c.DocumentVersion !== documentPin.version ||
      c.Comment !== 'portfolio-demo-' + requestId ||
      !Array.isArray(c.InstanceIds) || c.InstanceIds.length !== 1 ||
      c.InstanceIds[0] !== target.instance ||
      !['Pending', 'InProgress', 'Success'].includes(c.Status))
    return deny('unexpected-send-response');
  return { allowed: true, commandId: c.CommandId, privateReady: false };
}

export function verifyInvocation({ target, documentPin, commandId, response } = {}) {
  if (!validTarget(target) || !validPin(documentPin) ||
      typeof commandId !== 'string' || !UUID.test(commandId))
    return deny('invalid-command-context');
  const v = response;
  if (!v || v.CommandId !== commandId || v.InstanceId !== target.instance ||
      v.DocumentName !== DOCUMENT || v.DocumentVersion !== documentPin.version ||
      v.PluginName !== STEP) return deny('unexpected-invocation');
  if (v.Status !== 'Success' || v.StatusDetails !== 'Success' || v.ResponseCode !== 0 ||
      typeof v.StandardOutputContent !== 'string' ||
      v.StandardOutputContent.trimEnd().split(/\r?\n/).at(-1) !== 'PRIVATE_DEMO_READY')
    return deny('private-demo-not-verified');
  // Historical successful invocation is not a public URL or proof of current health.
  return { allowed: true, commandId, privateReady: true };
}
