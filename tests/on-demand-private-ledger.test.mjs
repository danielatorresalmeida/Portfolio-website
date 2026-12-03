import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initializeStore, reserveInStore, closeVerifiedInStore, statusInStore } from '../ops/approval/private-ledger.mjs';

const exec = promisify(execFile);
const now = Date.UTC(2026, 11, 3, 10);
const id = n => n.toString(16).padStart(32, '0');
const target = { account: '123456789012', instance: 'i-0123456789abcdef0', region: 'eu-north-1', profile: 'test' };
const stopped = () => ({ allowed: true, ec2State: 'stopped' });
const init = dir => initializeStore(dir, { target }, stopped);
const request = n => ({ id: id(n), project: 'devflow', now, target });
const moduleUrl = new URL('../ops/approval/private-ledger.mjs', import.meta.url).href;
let dir;
beforeEach(() => {
  dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-ledger-')));
  fs.chmodSync(dir, 0o700);
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

describe.skipIf(process.platform === 'win32')('private POSIX approval ledger', () => {
  it('initializes explicitly and never resets an existing ledger', () => {
    expect(init(dir).allowed).toBe(true);
    expect(fs.statSync(path.join(dir, 'reservations.json')).mode & 0o777).toBe(0o600);
    expect(reserveInStore(dir, request(1)).allowed).toBe(true);
    expect(init(dir).reason).toBe('store-not-empty');
    expect(reserveInStore(dir, request(1)).reason).toBe('duplicate-request');
  });
  it('fails closed when the ledger is absent or corrupt', () => {
    expect(reserveInStore(dir, request(1)).reason).toBe('reconciliation-required');
    expect(fs.existsSync(path.join(dir, '.approval-lock'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'reservations.json'))).toBe(false);
  });
  it('does not silently replace invalid JSON', () => {
    init(dir);
    const file = path.join(dir, 'reservations.json');
    fs.writeFileSync(file, '{invalid');
    expect(reserveInStore(dir, request(1)).allowed).toBe(false);
    expect(fs.readFileSync(file, 'utf8')).toBe('{invalid');
    expect(fs.existsSync(path.join(dir, '.approval-lock'))).toBe(true);
  });
  it('rejects permissive directory and file permissions', () => {
    fs.chmodSync(dir, 0o755);
    expect(init(dir).reason).toBe('unsafe-store');
    fs.chmodSync(dir, 0o700);
    init(dir);
    fs.chmodSync(path.join(dir, 'reservations.json'), 0o644);
    expect(reserveInStore(dir, request(1)).allowed).toBe(false);
  });
  it('rejects a symbolic link ledger without modifying its target', () => {
    const target = path.join(dir, 'target');
    fs.writeFileSync(target, 'untouched', { mode: 0o600 });
    fs.symlinkSync(target, path.join(dir, 'reservations.json'));
    expect(reserveInStore(dir, request(1)).allowed).toBe(false);
    expect(fs.readFileSync(target, 'utf8')).toBe('untouched');
  });
  it('blocks stale locks and interrupted temporary writes', () => {
    init(dir);
    const lock = path.join(dir, '.approval-lock');
    fs.mkdirSync(lock);
    expect(reserveInStore(dir, request(1)).reason).toBe('store-locked');
    fs.rmdirSync(lock);
    fs.writeFileSync(path.join(dir, '.pending-interrupted'), '{}');
    expect(reserveInStore(dir, request(1)).reason).toBe('reconciliation-required');
  });
  it('preserves reserved minutes across separate process invocations', async () => {
    init(dir);
    const script = `import { reserveInStore } from ${JSON.stringify(moduleUrl)};
      console.log(JSON.stringify(reserveInStore(process.argv[1], JSON.parse(process.argv[2]))));`;
    const run = async n => JSON.parse((await exec(process.execPath, ['--input-type=module', '-e', script, dir, JSON.stringify(request(n))])).stdout);
    expect((await run(1)).remainingMinutes).toBe(100);
    expect(closeVerifiedInStore(dir, { id: id(1), now, target }, () => ({ allowed: true, ec2State: 'running' })).reason).toBe('ec2-not-stopped');
    expect(closeVerifiedInStore(dir, { id: id(1), now, target }, stopped).allowed).toBe(true);
    expect((await run(2)).remainingMinutes).toBe(80);
  });
  it('binds the ledger to a verified stopped target and rejects other identities', () => {
    expect(initializeStore(dir, { target }, () => ({ allowed: true, ec2State: 'running' })).reason).toBe('ec2-not-stopped');
    expect(initializeStore(dir, { target }, () => ({ allowed: false })).reason).toBe('aws-target-verification-failed');
    expect(init(dir).allowed).toBe(true);
    expect(reserveInStore(dir, request(1)).allowed).toBe(true);
    for (const other of [{ ...target, account: '000000000000' }, { ...target, instance: 'i-00000000000000000' }]) {
      expect(statusInStore(dir, { now, target: other }).reason).toBe('aws-target-mismatch');
      expect(reserveInStore(dir, { ...request(2), target: other }).reason).toBe('aws-target-mismatch');
      let called = false;
      expect(closeVerifiedInStore(dir, { id: id(1), now, target: other }, () => { called = true; return stopped(); }).reason).toBe('aws-target-mismatch');
      expect(called).toBe(false);
    }
    const data = JSON.parse(fs.readFileSync(path.join(dir, 'reservations.json'), 'utf8'));
    expect(data.version).toBe(2);
    expect(data.target).toEqual({ account: target.account, instance: target.instance, region: target.region });
    expect(statusInStore(dir, { now, target }).openReservation.id).toBe(id(1));
  });
  it('rejects an unbound legacy ledger rather than silently migrating it', () => {
    const file = path.join(dir, 'reservations.json');
    fs.writeFileSync(file, JSON.stringify({ version: 1, records: [] }), { mode: 0o600 });
    expect(reserveInStore(dir, request(1)).reason).toBe('reconciliation-required');
    expect(JSON.parse(fs.readFileSync(file, 'utf8')).version).toBe(1);
  });
  it('allows at most one approval between concurrent processes', async () => {
    init(dir);
    const script = `import { reserveInStore } from ${JSON.stringify(moduleUrl)};
      console.log(JSON.stringify(reserveInStore(process.argv[1], JSON.parse(process.argv[2]))));`;
    const run = async n => JSON.parse((await exec(process.execPath, ['--input-type=module', '-e', script, dir, JSON.stringify(request(n))])).stdout);
    const results = await Promise.all([run(1), run(2)]);
    expect(results.filter(x => x.allowed)).toHaveLength(1);
    expect(['store-locked', 'unresolved-reservation']).toContain(results.find(x => !x.allowed).reason);
    const data = JSON.parse(fs.readFileSync(path.join(dir, 'reservations.json'), 'utf8'));
    expect(data.records).toHaveLength(1);
  });
});
