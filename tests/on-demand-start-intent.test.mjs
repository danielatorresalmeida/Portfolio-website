import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initializeStore, reserveInStore, statusInStore, closeVerifiedInStore, recordStartIntentInStore, reconcileStartInStore } from '../ops/approval/private-ledger.mjs';

const exec = promisify(execFile);
const now = Date.UTC(2026, 11, 3, 10);
const minute = 60_000;
const id = 'a'.repeat(32);
const target = { account: '123456789012', instance: 'i-0123456789abcdef0', region: 'eu-north-1', profile: 'test' };
const stopped = () => ({ allowed: true, ec2State: 'stopped' });
const observe = plan => ({ ec2: stopped(), watchdog: { ...plan.schedule, Arn: plan.expectedArn }, otherSchedulesCleared: true });
const moduleUrl = new URL('../ops/approval/private-ledger.mjs', import.meta.url).href;
let dir;
beforeEach(() => {
  dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-start-intent-')));
  fs.chmodSync(dir, 0o700);
  expect(initializeStore(dir, { target }, stopped).allowed).toBe(true);
  expect(reserveInStore(dir, { id, target, project: 'devflow', now }).allowed).toBe(true);
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));
const claim = (options = {}, dependencies = {}) =>
  recordStartIntentInStore(dir, { id, target, ...options }, { observe, clock: () => now, ...dependencies });
const status = () => statusInStore(dir, { now, target });

describe.skipIf(process.platform === 'win32')('durable single-use start intent', () => {
  it('consumes an approved intent without enabling live start, and rejects replay', () => {
    expect(claim()).toMatchObject({ allowed: true, requestId: id, startIntentAt: now, liveStartEnabled: false });
    expect(status().openReservation.startIntentAt).toBe(now);
    let queried = false;
    expect(claim({}, { observe: () => { queried = true; throw Error('unexpected'); } }).reason).toBe('start-intent-already-recorded');
    expect(queried).toBe(false);
    expect(status().remainingMinutes).toBe(100);
  });
  it('rejects missing observer, wrong target and missing reservation', () => {
    expect(recordStartIntentInStore(dir, { id, target }).reason).toBe('start-observer-not-configured');
    expect(claim({ target: { ...target, instance: 'i-00000000000000000' } }).reason).toBe('aws-target-mismatch');
    expect(claim({ id: 'b'.repeat(32) }).reason).toBe('no-approved-reservation');
    expect(status().openReservation.startIntentAt).toBeUndefined();
  });
  it.each([
    ['start-observation-failed', () => { throw Error('unavailable'); }],
    ['watchdog-not-verified', () => ({ ec2: stopped(), otherSchedulesCleared: true })],
    ['ec2-not-verified-stopped', p => ({ ...observe(p), ec2: { allowed: true, ec2State: 'running' } })],
    ['prior-watchdogs-unreconciled', p => ({ ...observe(p), otherSchedulesCleared: false })],
  ])('retains the preparation marker on %s and blocks retries', (reason, observer) => {
    expect(claim({}, { observe: observer }).reason).toBe(reason);
    expect(status().openReservation).toMatchObject({ preparationAt: now });
    expect(status().openReservation.startIntentAt).toBeUndefined();
    expect(claim().reason).toBe('preparation-already-recorded');
    expect(closeVerifiedInStore(dir, { id, now, target }, stopped).reason).toBe('start-intent-reconciliation-required');
  });
  it.each([[now + 3 * minute, 'insufficient-start-window'], [now - 1, 'invalid-start-clock']])
    ('rechecks the clock after observations and preserves preparation on failure', (after, reason) => {
      let calls = 0;
      expect(claim({}, { clock: () => calls++ === 0 ? now : after }).reason).toBe(reason);
      expect(status().openReservation.startIntentAt).toBeUndefined();
      expect(status().openReservation.preparationAt).toBe(now);
    });
  it('persists preparation before the observer can perform any side effect', () => {
    const result = claim({}, { observe: plan => {
      const data = JSON.parse(fs.readFileSync(path.join(dir, 'reservations.json'), 'utf8'));
      expect(data.records[0].preparationAt).toBe(now);
      expect(data.records[0].startIntentAt).toBeUndefined();
      return observe(plan);
    } });
    expect(result.allowed).toBe(true);
    expect(status().openReservation).toMatchObject({ preparationAt: now, startIntentAt: now });
  });
  it('blocks closure and subsequent approvals until the consumed intent is reconciled', () => {
    expect(claim().allowed).toBe(true);
    expect(closeVerifiedInStore(dir, { id, now, target }, stopped).reason).toBe('start-intent-reconciliation-required');
    expect(reserveInStore(dir, { id: 'b'.repeat(32), target, now, project: 'devflow' }).reason).toBe('unresolved-reservation');
    expect(status().openReservation.startIntentAt).toBe(now);
  });
  it('allows only one consumed intent across competing operator processes', async () => {
    const script = `import { recordStartIntentInStore } from ${JSON.stringify(moduleUrl)};
      const request = JSON.parse(process.argv[2]);
      const result = recordStartIntentInStore(process.argv[1], request, {
        clock: () => ${now},
        observe: plan => ({ ec2: { allowed: true, ec2State: 'stopped' }, watchdog: { ...plan.schedule, Arn: plan.expectedArn }, otherSchedulesCleared: true }),
      });
      console.log(JSON.stringify(result));`;
    const run = async () => JSON.parse((await exec(process.execPath, ['--input-type=module', '-e', script, dir, JSON.stringify({ id, target })])).stdout);
    const results = await Promise.all([run(), run()]);
    expect(results.filter(x => x.allowed)).toHaveLength(1);
    expect(['store-locked', 'start-intent-already-recorded']).toContain(results.find(x => !x.allowed).reason);
    expect(status().openReservation.startIntentAt).toBe(now);
  });
});

describe.skipIf(process.platform === 'win32')('consumed intent reconciliation', () => {
  const recoverAt = now + 22 * minute;
  const evidence = { ec2: stopped(), startSettled: true, watchdogsSettled: true };
  const recover = (opts = {}, dependencies = {}) =>
    reconcileStartInStore(dir, { id, target, ...opts }, {
      clock: () => recoverAt, observe: () => evidence, ...dependencies,
    });

  it('requires a consumed intent and an explicitly configured observer', () => {
    expect(recover().reason).toBe('no-consumed-open-intent');
    expect(claim().allowed).toBe(true);
    expect(reconcileStartInStore(dir, { id, target }).reason).toBe('reconciliation-observer-not-configured');
  });
  it('rejects premature reconciliation without invoking the observer', () => {
    expect(claim().allowed).toBe(true);
    let queried = false;
    expect(recover({}, { clock: () => recoverAt - 1, observe: () => { queried = true; return evidence; } }).reason).toBe('reconciliation-too-early');
    expect(queried).toBe(false);
  });
  it('preserves the consumed intent when observations fail or work remains unresolved', () => {
    expect(claim().allowed).toBe(true);
    for (const [observation, reason] of [
      [{ ...evidence, ec2: { allowed: true, ec2State: 'running' } }, 'ec2-not-verified-stopped'],
      [{ ...evidence, ec2: { allowed: false } }, 'ec2-not-verified-stopped'],
      [{ ...evidence, startSettled: false }, 'start-not-reconciled'],
      [{ ...evidence, watchdogsSettled: false }, 'watchdogs-not-reconciled'],
    ]) expect(recover({}, { observe: () => observation }).reason).toBe(reason);
    expect(recover({}, { observe: () => { throw Error('unavailable'); } }).reason).toBe('reconciliation-observation-failed');
    expect(recover({ target: { ...target, instance: 'i-00000000000000000' } }).reason).toBe('aws-target-mismatch');
    let calls = 0;
    expect(recover({}, { clock: () => calls++ === 0 ? recoverAt : recoverAt - 1 }).reason).toBe('invalid-reconciliation-clock');
    expect(statusInStore(dir, { now: recoverAt, target }).openReservation.startIntentAt).toBe(now);
  });
  it('durably closes a reconciled intent without erasing its history or refunding minutes', () => {
    expect(claim().allowed).toBe(true);
    expect(recover()).toMatchObject({ allowed: true, reconciledAt: recoverAt, liveStartEnabled: false });
    expect(recover().reason).toBe('no-consumed-open-intent');
    const data = JSON.parse(fs.readFileSync(path.join(dir, 'reservations.json'), 'utf8'));
    expect(data.records[0]).toMatchObject({ id, status: 'closed', startIntentAt: now, reconciledAt: recoverAt });
    expect(statusInStore(dir, { now: recoverAt, target })).toMatchObject({ remainingMinutes: 100, openReservation: null });
    expect(reserveInStore(dir, { id, target, project: 'devflow', now: recoverAt }).reason).toBe('duplicate-request');
    expect(reserveInStore(dir, { id: 'b'.repeat(32), target, project: 'devflow', now: recoverAt }).remainingMinutes).toBe(80);
  });
  it('reconciles an interrupted preparation without inventing a start intent', () => {
    expect(claim({}, { observe: () => { throw Error('ambiguous side effect'); } }).reason).toBe('start-observation-failed');
    expect(recover({}, { observe: () => ({ ...evidence, watchdogsSettled: false }) }).reason).toBe('watchdogs-not-reconciled');
    expect(recover().allowed).toBe(true);
    const data = JSON.parse(fs.readFileSync(path.join(dir, 'reservations.json'), 'utf8'));
    expect(data.records[0]).toMatchObject({ id, status: 'closed', preparationAt: now, reconciledAt: recoverAt });
    expect(data.records[0].startIntentAt).toBeUndefined();
    expect(statusInStore(dir, { now: recoverAt, target })).toMatchObject({ remainingMinutes: 100, openReservation: null });
    expect(reserveInStore(dir, { id, target, project: 'devflow', now: recoverAt }).reason).toBe('duplicate-request');
  });
  it('serializes competing reconciliation processes', async () => {
    expect(claim().allowed).toBe(true);
    const script = `import { reconcileStartInStore } from ${JSON.stringify(moduleUrl)};
      console.log(JSON.stringify(reconcileStartInStore(process.argv[1], JSON.parse(process.argv[2]), {
        clock: () => ${recoverAt},
        observe: () => ({ ec2: { allowed: true, ec2State: 'stopped' }, startSettled: true, watchdogsSettled: true }),
      })));`;
    const run = async () => JSON.parse((await exec(process.execPath, ['--input-type=module', '-e', script, dir, JSON.stringify({ id, target })])).stdout);
    const results = await Promise.all([run(), run()]);
    expect(results.filter(x => x.allowed)).toHaveLength(1);
    expect(['store-locked', 'no-consumed-open-intent']).toContain(results.find(x => !x.allowed).reason);
  });
});
