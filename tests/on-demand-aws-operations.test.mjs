import { describe, expect, it } from 'vitest';
import { reserveDemo } from '../ops/approval/reservation-policy.mjs';
import { buildAwsStartCommands, buildInvocationQuery, verifyCreatedWatchdog, verifyStartResponse, verifySentCommand, verifyInvocation } from '../ops/approval/aws-operations.mjs';

const now = Date.UTC(2026, 11, 3, 10);
const id = 'a'.repeat(32);
const target = { account: '123456789012', instance: 'i-0123456789abcdef0', region: 'eu-north-1', profile: 'test' };
const documentPin = { version: '2', hash: 'b'.repeat(64) };
const records = reserveDemo({ records: [], id, project: 'devflow', now }).records;
const args = { records, id, now, target, documentPin };
const built = buildAwsStartCommands(args);
const commandId = '12345678-1234-1234-1234-123456789abc';
const sent = { Command: { CommandId: commandId, DocumentName: 'PortfolioStartDevFlowDemo',
  DocumentVersion: '2', Comment: 'portfolio-demo-' + id, InstanceIds: [target.instance], Status: 'Pending' } };
const invoked = { CommandId: commandId, InstanceId: target.instance, DocumentName: 'PortfolioStartDevFlowDemo',
  DocumentVersion: '2', PluginName: 'startDevFlow', Status: 'Success', StatusDetails: 'Success', ResponseCode: 0,
  StandardOutputContent: 'storage verified\nPRIVATE_DEMO_READY\n' };

describe('fixed AWS operation request and response contract', () => {
  it('only prepares commands for an unused valid reservation and pinned document', () => {
    expect(built.allowed).toBe(true);
    expect(built.liveStartEnabled).toBe(false);
    expect(buildAwsStartCommands({ ...args, documentPin: { ...documentPin, version: '$LATEST' } }).reason).toBe('invalid-document-pin');
    expect(buildAwsStartCommands({ ...args, documentPin: { ...documentPin, hash: 'bad' } }).reason).toBe('invalid-document-pin');
    expect(buildAwsStartCommands({ ...args, records: [{ ...records[0], startIntentAt: now }] }).reason).toBe('start-intent-already-recorded');
    expect(buildAwsStartCommands({ ...args, target: { ...target, profile: '--debug' } }).reason).toBe('invalid-aws-target');
  });
  it('constructs fixed scoped AWS arguments and a parameter-free pinned SSM request', () => {
    const c = built.commands;
    expect(c.listWatchdogs.slice(0, 4)).toEqual(['scheduler', 'list-schedules', '--group-name', built.plan.schedule.GroupName]);
    expect(c.createWatchdog.slice(0, 3)).toEqual(['scheduler', 'create-schedule', '--cli-input-json']);
    expect(JSON.parse(c.createWatchdog[3])).toEqual(built.plan.schedule);
    expect(c.getWatchdog.slice(0, 6)).toEqual(['scheduler', 'get-schedule', '--group-name', built.plan.schedule.GroupName, '--name', built.plan.schedule.Name]);
    expect(c.startInstance.slice(0, 4)).toEqual(['ec2', 'start-instances', '--instance-ids', target.instance]);
    expect(c.sendDemoCommand.slice(0, 14)).toEqual(['ssm', 'send-command', '--document-name', 'PortfolioStartDevFlowDemo',
      '--document-version', '2', '--document-hash', documentPin.hash, '--document-hash-type', 'Sha256',
      '--instance-ids', target.instance, '--timeout-seconds', '60']);
    for (const command of Object.values(c)) {
      expect(command).toContain('--region'); expect(command).toContain(target.region);
      expect(command).not.toContain('--no-verify-ssl');
      expect(command).not.toContain('--parameters');
    }
  });
  it('requires matching create response and independent schedule readback', () => {
    const created = { ScheduleArn: built.plan.expectedArn };
    const observed = { ...built.plan.schedule, Arn: built.plan.expectedArn };
    expect(verifyCreatedWatchdog(built.plan, created, observed)).toBe(true);
    expect(verifyCreatedWatchdog(built.plan, { ScheduleArn: 'wrong' }, observed)).toBe(false);
    expect(verifyCreatedWatchdog(built.plan, created, { ...observed, State: 'DISABLED' })).toBe(false);
  });
  it('validates a start response without claiming readiness', () => {
    const instance = { InstanceId: target.instance, PreviousState: { Name: 'stopped' }, CurrentState: { Name: 'pending' } };
    expect(verifyStartResponse(target, { StartingInstances: [instance] })).toBe(true);
    expect(verifyStartResponse(target, { StartingInstances: [instance, instance] })).toBe(false);
    expect(verifyStartResponse(target, { StartingInstances: [{ ...instance, PreviousState: { Name: 'running' } }] })).toBe(false);
    expect(verifyStartResponse(target, { StartingInstances: [{ ...instance, InstanceId: 'i-00000000000000000' }] })).toBe(false);
  });
  it('requires the accepted command identity, version, request ID and sole instance', () => {
    const verify = response => verifySentCommand({ target, documentPin, requestId: id, response });
    expect(verify(sent)).toEqual({ allowed: true, commandId, privateReady: false });
    for (const change of [{ DocumentVersion: '3' }, { Comment: 'wrong' }, { InstanceIds: [] }, { CommandId: 'bad' }, { Status: 'Failed' }])
      expect(verify({ Command: { ...sent.Command, ...change } }).allowed).toBe(false);
  });
  it('builds a fixed invocation query and checks exact success evidence', () => {
    expect(buildInvocationQuery({ target, commandId }).args.slice(0, 8)).toEqual(['ssm', 'get-command-invocation', '--command-id', commandId,
      '--instance-id', target.instance, '--plugin-name', 'startDevFlow']);
    expect(buildInvocationQuery({ target, commandId: '--debug' }).allowed).toBe(false);
    const verify = response => verifyInvocation({ target, documentPin, commandId, response });
    expect(verify(invoked)).toEqual({ allowed: true, commandId, privateReady: true });
    for (const change of [{ Status: 'InProgress' }, { StatusDetails: 'Delivery Timed Out' }, { ResponseCode: 1 }, { PluginName: 'other' },
      { InstanceId: 'i-other' }, { DocumentVersion: '3' }, { CommandId: 'wrong' }, { StandardOutputContent: 'PRIVATE_DEMO_READY_NOT' },
      { StandardOutputContent: 'PRIVATE_DEMO_READY\nerror later' }])
      expect(verify({ ...invoked, ...change }).allowed).toBe(false);
  });
});
