import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';

const cli = fileURLToPath(new URL('../ops/approval/demo-manager.mjs', import.meta.url));
const root = fileURLToPath(new URL('../', import.meta.url));
const id = 'a'.repeat(32);
let tmp, dir, clock, env;
beforeEach(() => {
  tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'demo-manager-')));
  dir = path.join(tmp, 'private');
  fs.mkdirSync(dir, { mode: 0o700 });
  clock = path.join(tmp, 'test-clock.cjs');
  fs.writeFileSync(clock, 'Date.now = () => Date.UTC(2026, 11, 3, 10);');
  const account = '123456789012', instance = 'i-0123456789abcdef0';
  const fakeAws = path.join(tmp, 'aws');
  fs.writeFileSync(fakeAws, `#!${process.execPath}
const [service, op] = process.argv.slice(2);
const account = '${account}', instance = '${instance}';
const state = process.env.TEST_EC2_STATE;
if (state === 'error') process.exit(1);
if (service === 'sts' && op === 'get-caller-identity') console.log(JSON.stringify({ Account: account, Arn: 'arn:aws:iam::' + account + ':role/test' }));
else if (service === 'ec2' && op === 'describe-instances') console.log(JSON.stringify({ Reservations: [{ OwnerId: account, Instances: [{ InstanceId: instance, State: { Name: state } }] }] }));
else if (service === 'ssm' && op === 'describe-instance-information') console.log(JSON.stringify({ InstanceInformationList: [] }));
else process.exit(2);
`, { mode: 0o700 });
  env = { ...process.env, PATH: tmp + path.delimiter + process.env.PATH,
    PORTFOLIO_AWS_ACCOUNT: account, PORTFOLIO_AWS_INSTANCE: instance,
    PORTFOLIO_AWS_PROFILE: 'test', TEST_EC2_STATE: 'stopped' };
});
afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));

function run(...args) {
  const result = spawnSync(process.execPath, ['--require', clock, cli, ...args], { encoding: 'utf8', env });
  if (result.error) throw result.error;
  expect(result.stderr).toBe('');
  return { code: result.status, ...JSON.parse(result.stdout) };
}
const local = (...args) => run('--store', dir, ...args);

describe.skipIf(process.platform === 'win32')('offline demo manager CLI', () => {
  it('generates opaque IDs without creating records', () => {
    const first = run('new-id'), second = run('new-id');
    expect(first.code).toBe(0);
    expect(first.requestId).toMatch(/^[a-f0-9]{32}$/);
    expect(second.requestId).not.toBe(first.requestId);
    expect(fs.readdirSync(dir)).toEqual([]);
  });
  it('rejects storage inside the checkout and relative paths', () => {
    expect(run('--store', path.resolve(root), 'status').reason).toBe('store-must-be-canonical-and-outside-checkout');
    expect(run('--store', '.', 'status').code).toBe(1);
  });
  it('requires explicit initialization and never resets an existing store', () => {
    expect(local('init').code).toBe(1);
    expect(fs.readdirSync(dir)).toEqual([]);
    expect(local('init', '--confirm-new-store').code).toBe(0);
    expect(local('init', '--confirm-new-store').reason).toBe('store-not-empty');
    expect(local('status').remainingMinutes).toBe(120);
  });
  it('requires approval and exposes the outstanding reservation in status', () => {
    local('init', '--confirm-new-store');
    expect(local('reserve', 'devflow', id).code).toBe(1);
    expect(local('reserve', 'opus', id, '--confirm-approved').reason).toBe('unknown-project');
    expect(local('reserve', 'devflow', id, '--confirm-approved').code).toBe(0);
    const status = local('status');
    expect(status.remainingMinutes).toBe(100);
    expect(status.openReservation).toMatchObject({ id, project: 'devflow', overdue: false });
    expect(local('reserve', 'devflow', id, '--confirm-approved').reason).toBe('duplicate-request');
  });
  it('requires actual AWS stop verification before closing and keeps the reservation charged', () => {
    local('init', '--confirm-new-store');
    local('reserve', 'devflow', id, '--confirm-approved');
    expect(local('close', id).code).toBe(1);
    expect(local('status').openReservation.id).toBe(id);
    expect(local('close', id, '--confirm-ec2-stopped').code).toBe(1);
    for (const state of ['running', 'pending', 'stopping', 'terminated', 'error']) {
      env.TEST_EC2_STATE = state;
      expect(local('close', id, '--verify-ec2-stopped').code).toBe(1);
      expect(local('status').openReservation.id).toBe(id);
    }
    env.TEST_EC2_STATE = 'stopped';
    expect(local('close', id, '--verify-ec2-stopped').code).toBe(0);
    expect(local('status')).toMatchObject({ openReservation: null, remainingMinutes: 100 });
  });
  it('rejects extra arguments and does not implement cloud commands', () => {
    expect(local('init', '--confirm-new-store', 'extra').code).toBe(1);
    expect(local('start', 'devflow').code).toBe(1);
    expect(fs.readdirSync(dir)).toEqual([]);
  });
});
