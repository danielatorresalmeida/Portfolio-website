import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initializeStore, reserveInStore, statusInStore, closeVerifiedInStore, runDemoSimulationInStore } from '../ops/approval/private-ledger.mjs';

const now = Date.UTC(2026, 11, 3, 10);
const id = 'a'.repeat(32);
const target = { account: '123456789012', instance: 'i-0123456789abcdef0', region: 'eu-north-1', profile: 'test' };
const documentPin = { version: '2', hash: 'b'.repeat(64) };
const commandId = '12345678-1234-1234-1234-123456789abc';
const stopped = () => ({ allowed: true, ec2State: 'stopped' });
let dir;
beforeEach(() => {
  dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-pilot-')));
  fs.chmodSync(dir, 0o700);
  expect(initializeStore(dir, { target }, stopped).allowed).toBe(true);
  expect(reserveInStore(dir, { id, target, project: 'devflow', now }).allowed).toBe(true);
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));
const journal = () => JSON.parse(fs.readFileSync(path.join(dir, 'reservations.json'), 'utf8')).records[0];

function fake(fail) {
  let state = 'stopped', schedule;
  const writes = [];
  function simulate(args) {
    const op = args.slice(0, 2).join(':');
    switch (op) {
      case 'sts:get-caller-identity': return { Account: target.account, Arn: 'arn:aws:iam::' + target.account + ':role/test' };
      case 'ec2:describe-instances': return { Reservations: [{ OwnerId: target.account, Instances: [{ InstanceId: target.instance, State: { Name: state } }] }] };
      case 'ssm:describe-instance-information': return { InstanceInformationList: [{ InstanceId: target.instance, PingStatus: fail === 'offline' ? 'ConnectionLost' : 'Online' }] };
      case 'scheduler:list-schedules': return { Schedules: fail === 'stale' ? [{}] : [] };
      case 'scheduler:create-schedule':
        expect(journal().preparationAt).toBe(now);
        writes.push(op);
        schedule = JSON.parse(args[args.indexOf('--cli-input-json') + 1]);
        if (fail === 'create') throw Error('ambiguous');
        return { ScheduleArn: 'arn:aws:scheduler:' + target.region + ':' + target.account + ':schedule/' + schedule.GroupName + '/' + schedule.Name };
      case 'scheduler:get-schedule': return { ...schedule, Arn: 'arn:aws:scheduler:' + target.region + ':' + target.account + ':schedule/' + schedule.GroupName + '/' + schedule.Name, State: fail === 'watchdog' ? 'DISABLED' : 'ENABLED' };
      case 'ec2:start-instances':
        expect(journal().ec2DispatchAt).toBe(now);
        writes.push(op); state = 'running';
        if (fail === 'start') throw Error('ambiguous');
        return { StartingInstances: [{ InstanceId: target.instance, PreviousState: { Name: 'stopped' }, CurrentState: { Name: 'pending' } }] };
      case 'ssm:send-command':
        expect(journal().ssmDispatchAt).toBe(now);
        writes.push(op);
        if (fail === 'send') throw Error('ambiguous');
        return { Command: { CommandId: commandId, DocumentName: 'PortfolioStartDevFlowDemo', DocumentVersion: '2', Comment: 'portfolio-demo-' + id, InstanceIds: [target.instance], Status: 'Pending' } };
      case 'ssm:get-command-invocation':
        expect(journal().commandId).toBe(commandId);
        return { CommandId: commandId, InstanceId: target.instance, DocumentName: 'PortfolioStartDevFlowDemo', DocumentVersion: '2', PluginName: 'startDevFlow', Status: 'Success', StatusDetails: 'Success', ResponseCode: 0, StandardOutputContent: fail === 'ready' ? 'not ready' : 'PRIVATE_DEMO_READY\n' };
      default: throw Error('unexpected operation');
    }
  }
  return { simulate, writes };
}
function run(f, clock = () => now) {
  return runDemoSimulationInStore(dir, { id, target, documentPin }, { simulate: f.simulate, clock });
}
describe.skipIf(process.platform === 'win32')('integrated offline pilot', () => {
  it('journals each dispatch and correlates simulated readiness without enabling live start', () => {
    const f = fake();
    expect(run(f)).toMatchObject({ allowed: true, commandId, simulatedPrivateReady: true, liveStartEnabled: false });
    expect(f.writes).toEqual(['scheduler:create-schedule', 'ec2:start-instances', 'ssm:send-command']);
    expect(journal()).toMatchObject({ preparationAt: now, startIntentAt: now, ec2DispatchAt: now, ssmDispatchAt: now, commandId, privateReadyAt: now });
    expect(run(f).allowed).toBe(false);
    expect(f.writes).toHaveLength(3);
    expect(statusInStore(dir, { now, target }).remainingMinutes).toBe(100);
  });
  it.each([
    ['stale', 'prior-watchdogs-unreconciled', 0],
    ['create', 'watchdog-outcome-uncertain', 1],
    ['watchdog', 'watchdog-not-verified', 1],
    ['start', 'ec2-start-outcome-uncertain', 2],
    ['offline', 'ssm-not-verified-online', 2],
    ['send', 'ssm-send-outcome-uncertain', 3],
    ['ready', 'private-demo-not-verified', 3],
  ])('stops issuing writes after %s failure', (failure, reason, writes) => {
    const f = fake(failure);
    expect(run(f).reason).toBe(reason);
    expect(f.writes).toHaveLength(writes);
    expect(journal().privateReadyAt).toBeUndefined();
    if (writes) {
      expect(journal().preparationAt).toBe(now);
      expect(closeVerifiedInStore(dir, { id, now, target }, stopped).reason).toBe('start-intent-reconciliation-required');
      expect(run(f).allowed).toBe(false);
      expect(f.writes).toHaveLength(writes);
    }
  });
  it('requires an explicitly injected simulation', () => {
    expect(runDemoSimulationInStore(dir, { id, target, documentPin }).reason).toBe('simulation-not-configured');
    expect(journal().preparationAt).toBeUndefined();
  });
});
