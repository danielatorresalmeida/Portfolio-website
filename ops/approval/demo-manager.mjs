#!/usr/bin/env node
// Trusted local operator only. AWS integration is read-only; no cloud writes or email.
import path from 'node:path';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { initializeStore, reserveInStore, closeVerifiedInStore, statusInStore } from './private-ledger.mjs';

import { inspectAws } from './aws-status.mjs';

const usage = [
  'node ops/approval/demo-manager.mjs aws-status',
  'node ops/approval/demo-manager.mjs new-id',
  'node ops/approval/demo-manager.mjs --store /private/canonical/path status',
  'node ops/approval/demo-manager.mjs --store /private/canonical/path init --confirm-new-store',
  'node ops/approval/demo-manager.mjs --store /private/canonical/path reserve devflow REQUEST_ID --confirm-approved',
  'node ops/approval/demo-manager.mjs --store /private/canonical/path close REQUEST_ID --verify-ec2-stopped',
].join('\n');
const deny = reason => ({ allowed: false, reason });
const repo = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));

function safeStore(dir) {
  try {
    if (!path.isAbsolute(dir) || path.resolve(dir) !== dir ||
        realpathSync(dir) !== dir) return false;
    const relative = path.relative(repo, dir);
    return relative !== '' && (relative === '..' || relative.startsWith('..' + path.sep));
  } catch { return false; }
}

function awsTarget() {
  return { account: process.env.PORTFOLIO_AWS_ACCOUNT,
    instance: process.env.PORTFOLIO_AWS_INSTANCE,
    region: 'eu-north-1', profile: process.env.PORTFOLIO_AWS_PROFILE };
}

function run(args) {
  if (args.length === 1 && args[0] === 'aws-status') return inspectAws(awsTarget());
  if (args.length === 1 && args[0] === 'new-id') {
    return { allowed: true, requestId: randomBytes(16).toString('hex') };
  }
  if (args.length < 3 || args[0] !== '--store') return deny('invalid-arguments');
  const [, dir, operation, ...rest] = args;
  if (!safeStore(dir)) return deny('store-must-be-canonical-and-outside-checkout');
  const now = Date.now();
  if (operation === 'status' && rest.length === 0)
    return statusInStore(dir, { now, target: awsTarget() });
  if (operation === 'init' && rest.length === 1 && rest[0] === '--confirm-new-store')
    return initializeStore(dir, { target: awsTarget() });
  if (operation === 'reserve' && rest.length === 3 && rest[2] === '--confirm-approved')
    return reserveInStore(dir, { project: rest[0], id: rest[1], now, target: awsTarget() });
  if (operation === 'close' && rest.length === 2 && rest[1] === '--verify-ec2-stopped')
    return closeVerifiedInStore(dir, { id: rest[0], now, target: awsTarget() });
  return deny('invalid-arguments-or-missing-confirmation');
}

if (process.argv.length === 3 && process.argv[2] === '--help') {
  console.log(usage);
  console.log('\nAWS operations are read-only. Reuse the same request ID for retries. Initialization and closure require a fresh AWS stopped-state query. Every ledger operation requires the same target identity.');
} else {
  let result;
  try { result = run(process.argv.slice(2)); }
  catch { result = deny('operator-error'); }
  console.log(JSON.stringify(result, null, 2));
  if (!result.allowed) process.exitCode = 1;
}
