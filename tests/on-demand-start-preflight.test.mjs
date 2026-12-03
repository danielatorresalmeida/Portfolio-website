import { describe, expect, it } from 'vitest';
import { reserveDemo } from '../ops/approval/reservation-policy.mjs';
import { planStart, verifyWatchdog, checkStartPreflight } from '../ops/approval/start-preflight.mjs';

const now = Date.UTC(2026, 11, 3, 10);
const minute = 60_000;
const id = 'a'.repeat(32);
const target = { account: '123456789012', instance: 'i-0123456789abcdef0', region: 'eu-north-1', profile: 'test' };
const records = reserveDemo({ records: [], id, project: 'devflow', now }).records;
const args = { records, id, now, target };
const stopped = { allowed: true, ec2State: 'stopped' };
const plan = planStart(args);
const readback = () => ({ ...structuredClone(plan.schedule), Arn: plan.expectedArn });
const gate = overrides => checkStartPreflight({ ...args, ec2: stopped, watchdog: readback(), otherSchedulesCleared: true, ...overrides });

describe('offline start preflight and independent watchdog', () => {
  it('creates a deterministic one-time normal stop request for only the reserved host', () => {
    expect(plan.allowed).toBe(true);
    expect(plan.stopAt).toBe(now + 18 * minute);
    expect(plan.deadline).toBe(now + 20 * minute);
    expect(plan.schedule).toMatchObject({
      Name: 'demo-stop-' + id, GroupName: 'portfolio-demo-watchdogs', ClientToken: id,
      ScheduleExpression: 'at(2026-12-03T10:18:00)', ScheduleExpressionTimezone: 'UTC',
      FlexibleTimeWindow: { Mode: 'OFF' }, State: 'ENABLED', ActionAfterCompletion: 'NONE',
      Target: { Arn: 'arn:aws:scheduler:::aws-sdk:ec2:stopInstances',
        RoleArn: 'arn:aws:iam::123456789012:role/PortfolioDemoWatchdogStopRole',
        RetryPolicy: { MaximumEventAgeInSeconds: 60, MaximumRetryAttempts: 0 } },
    });
    expect(JSON.parse(plan.schedule.Target.Input)).toEqual({ InstanceIds: [target.instance] });
    expect(planStart(args)).toEqual(plan);
  });
  it('rounds the watchdog earlier and refuses a late boot', () => {
    const n = now + 59_999;
    const r = reserveDemo({ records: [], id, project: 'devflow', now: n }).records;
    expect(planStart({ ...args, now: n, records: r }).stopAt).toBe(now + 18 * minute);
    expect(planStart({ ...args, now: now + 2 * minute }).allowed).toBe(true);
    expect(planStart({ ...args, now: now + 2 * minute + 1 }).reason).toBe('insufficient-start-window');
    expect(planStart({ ...args, now: now + 20 * minute }).allowed).toBe(false);
  });
  it('requires an outstanding valid approval', () => {
    expect(planStart({ ...args, records: [] }).reason).toBe('no-approved-reservation');
    expect(planStart({ ...args, records: [{ ...records[0], status: 'closed' }] }).reason).toBe('no-approved-reservation');
    expect(planStart({ ...args, id: 'b'.repeat(32) }).reason).toBe('no-approved-reservation');
    expect(planStart({ ...args, target: { ...target, region: 'us-east-1' } }).reason).toBe('invalid-aws-target');
  });
  it('validates readback and rejects changed identity, deadline, target and retry policy', () => {
    expect(verifyWatchdog(plan, readback())).toBe(true);
    for (const change of [
      { Arn: 'arn:wrong' }, { Name: 'other' }, { GroupName: 'default' },
      { ScheduleExpression: 'at(2026-12-03T11:00:00)' },
      { ScheduleExpressionTimezone: 'Europe/Lisbon' }, { State: 'DISABLED' },
      { ActionAfterCompletion: 'DELETE' }, { FlexibleTimeWindow: { Mode: 'FLEXIBLE' } },
      { StartDate: now }, { EndDate: now },
      { Target: { ...plan.schedule.Target, Input: '{"InstanceIds":["i-other"]}' } },
      { Target: { ...plan.schedule.Target, Input: '{"InstanceIds":["i-0123456789abcdef0"],"Force":true}' } },
      { Target: { ...plan.schedule.Target, RoleArn: 'arn:wrong' } },
      { Target: { ...plan.schedule.Target, Arn: 'arn:aws:scheduler:::aws-sdk:ec2:terminateInstances' } },
      { Target: { ...plan.schedule.Target, RetryPolicy: { MaximumEventAgeInSeconds: 60, MaximumRetryAttempts: 2 } } },
      { Target: { ...plan.schedule.Target, Input: 'invalid JSON' } },
    ]) expect(verifyWatchdog(plan, { ...readback(), ...change })).toBe(false);
  });
  it('fails closed without verified stopped state and reconciled watchdogs', () => {
    for (const state of ['running', 'pending', 'stopping', 'terminated'])
      expect(gate({ ec2: { allowed: true, ec2State: state } }).reason).toBe('ec2-not-verified-stopped');
    expect(gate({ ec2: { allowed: false } }).reason).toBe('ec2-not-verified-stopped');
    expect(gate({ otherSchedulesCleared: false }).reason).toBe('prior-watchdogs-unreconciled');
    expect(gate({ watchdog: null }).reason).toBe('watchdog-not-verified');
  });
  it('never returns permission to perform a live start', () => {
    expect(gate()).toEqual({ allowed: true, requestId: id,
      deadline: now + 20 * minute, stopAt: now + 18 * minute,
      next: 'record-single-use-start-intent', liveStartEnabled: false });
  });
});
