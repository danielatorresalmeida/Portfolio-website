import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initializeStore, reserveInStore, closeInStore } from '../ops/approval/private-ledger.mjs';

const exec = promisify(execFile);
const now = Date.UTC(2026, 11, 3, 10);
const id = n => n.toString(16).padStart(32, '0');
const request = n => ({ id: id(n), project: 'devflow', now });
const moduleUrl = new URL('../ops/approval/private-ledger.mjs', import.meta.url).href;
let dir;
beforeEach(() => {
  dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-ledger-')));
  fs.chmodSync(dir, 0o700);
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

describe.skipIf(process.platform === 'win32')('private POSIX approval ledger', () => {
  it('initializes explicitly and never resets an existing ledger', () => {
    expect(initializeStore(dir).allowed).toBe(true);
    expect(fs.statSync(path.join(dir, 'reservations.json')).mode & 0o777).toBe(0o600);
    expect(reserveInStore(dir, request(1)).allowed).toBe(true);
    expect(initializeStore(dir).reason).toBe('store-not-empty');
    expect(reserveInStore(dir, request(1)).reason).toBe('duplicate-request');
  });
  it('fails closed when the ledger is absent or corrupt', () => {
    expect(reserveInStore(dir, request(1)).reason).toBe('reconciliation-required');
    expect(fs.existsSync(path.join(dir, '.approval-lock'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'reservations.json'))).toBe(false);
  });
  it('does not silently replace invalid JSON', () => {
    initializeStore(dir);
    const file = path.join(dir, 'reservations.json');
    fs.writeFileSync(file, '{invalid');
    expect(reserveInStore(dir, request(1)).allowed).toBe(false);
    expect(fs.readFileSync(file, 'utf8')).toBe('{invalid');
    expect(fs.existsSync(path.join(dir, '.approval-lock'))).toBe(true);
  });
  it('rejects permissive directory and file permissions', () => {
    fs.chmodSync(dir, 0o755);
    expect(initializeStore(dir).reason).toBe('unsafe-store');
    fs.chmodSync(dir, 0o700);
    initializeStore(dir);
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
    initializeStore(dir);
    const lock = path.join(dir, '.approval-lock');
    fs.mkdirSync(lock);
    expect(reserveInStore(dir, request(1)).reason).toBe('store-locked');
    fs.rmdirSync(lock);
    fs.writeFileSync(path.join(dir, '.pending-interrupted'), '{}');
    expect(reserveInStore(dir, request(1)).reason).toBe('reconciliation-required');
  });
  it('preserves reserved minutes across separate process invocations', async () => {
    initializeStore(dir);
    const script = `import { reserveInStore } from ${JSON.stringify(moduleUrl)};
      console.log(JSON.stringify(reserveInStore(process.argv[1], JSON.parse(process.argv[2]))));`;
    const run = async n => JSON.parse((await exec(process.execPath, ['--input-type=module', '-e', script, dir, JSON.stringify(request(n))])).stdout);
    expect((await run(1)).remainingMinutes).toBe(100);
    expect(closeInStore(dir, { id: id(1), now, instanceStopped: false }).reason).toBe('stop-not-confirmed');
    expect(closeInStore(dir, { id: id(1), now, instanceStopped: true }).allowed).toBe(true);
    expect((await run(2)).remainingMinutes).toBe(80);
  });
  it('allows at most one approval between concurrent processes', async () => {
    initializeStore(dir);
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
