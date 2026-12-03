// Operator-only local POSIX storage. Never run from a public website.
// Use one private local filesystem, one canonical directory, one operator UID.
// A crash can leave a lock behind; fail closed until manually reconciled.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { reserveDemo, closeDemo, validateLedger, reconcileDemo, RECONCILIATION_GRACE_MS, DAILY_LIMIT_MINUTES, RESERVATION_MINUTES } from './reservation-policy.mjs';

import { inspectAws, validTarget } from './aws-status.mjs';
import { planStart, checkStartPreflight } from './start-preflight.mjs';
import { buildAwsStartCommands, buildInvocationQuery, verifyCreatedWatchdog, verifyStartResponse, verifySentCommand, verifyInvocation } from './aws-operations.mjs';

const deny = reason => ({ allowed: false, reason });
const MAX_BYTES = 16 * 1024 * 1024;

function checkDirectory(dir) {
  if (typeof process.getuid !== 'function' || typeof dir !== 'string' ||
      !path.isAbsolute(dir) || path.resolve(dir) !== dir ||
      fs.realpathSync(dir) !== dir) throw Error('private canonical POSIX directory required');
  const st = fs.lstatSync(dir);
  if (!st.isDirectory() || st.uid !== process.getuid() ||
      (st.mode & 0o777) !== 0o700) throw Error('private directory must be owned and mode 0700');
}

function syncDirectory(dir) {
  const fd = fs.openSync(dir, fs.constants.O_RDONLY | fs.constants.O_DIRECTORY);
  try { fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
}

function identity(target) {
  return { account: target.account, region: target.region, instance: target.instance };
}
function sameTarget(a, b) {
  return a && Object.keys(a).sort().join(',') === 'account,instance,region' &&
    a.account === b.account && a.region === b.region && a.instance === b.instance;
}
function readLedger(dir, now, target) {
  const fd = fs.openSync(path.join(dir, 'reservations.json'),
    fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
  try {
    const st = fs.fstatSync(fd);
    if (!st.isFile() || st.uid !== process.getuid() || st.nlink !== 1 ||
        (st.mode & 0o777) !== 0o600 || st.size > MAX_BYTES)
      throw Error('unsafe ledger');
    const data = JSON.parse(fs.readFileSync(fd, 'utf8'));
    if (!data || Object.keys(data).sort().join(',') !== 'records,target,version' ||
        data.version !== 2 || !validateLedger(data.records, now))
      throw Error('invalid ledger');
    return sameTarget(data.target, target) ? data.records : null;
  } finally { fs.closeSync(fd); }
}

function durableWrite(dir, records, target) {
  const file = path.join(dir, 'reservations.json');
  const tmp = path.join(dir, '.pending-' + randomBytes(16).toString('hex'));
  const content = JSON.stringify({ version: 2, target: identity(target), records }) + '\n';
  if (Buffer.byteLength(content) > MAX_BYTES) throw Error('ledger size limit');
  try {
    const fd = fs.openSync(tmp, 'wx', 0o600);
    try {
      fs.fchmodSync(fd, 0o600);
      fs.writeFileSync(fd, content, 'utf8');
      fs.fsyncSync(fd);
    } finally { fs.closeSync(fd); }
    fs.renameSync(tmp, file);
    syncDirectory(dir);
  } finally {
    try { fs.unlinkSync(tmp); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
}

function transaction(dir, work) {
  try { checkDirectory(dir); } catch { return deny('unsafe-store'); }
  const lock = path.join(dir, '.approval-lock');
  try { fs.mkdirSync(lock, { mode: 0o700 }); }
  catch (e) { return deny(e.code === 'EEXIST' ? 'store-locked' : 'store-unavailable'); }
  let result;
  try {
    // Leftover temporary files are evidence of an interrupted write.
    if (fs.readdirSync(dir).some(name => name.startsWith('.pending-')))
      result = deny('reconciliation-required');
    else result = work();
  } catch {
    // A write may have reached disk even if a later fsync failed.
    // Preserve the lock on uncertain I/O failures.
    return deny('reconciliation-required');
  }
  try {
    fs.rmdirSync(lock);
    syncDirectory(dir);
  } catch { return deny('reconciliation-required'); }
  return result;
}

// Deliberate one-time initialization in a newly created empty private directory.
// Never automatically initialize when a normal read/reserve fails.
export function initializeStore(dir, { target } = {}, inspect = inspectAws) {
  if (!validTarget(target)) return deny('invalid-aws-target');
  return transaction(dir, () => {
    if (fs.readdirSync(dir).some(name => name !== '.approval-lock'))
      return deny('store-not-empty');
    let observation;
    try { observation = inspect(target); } catch { return deny('aws-query-failed'); }
    if (observation?.allowed !== true) return deny('aws-target-verification-failed');
    if (observation.ec2State !== 'stopped') return deny('ec2-not-stopped');
    durableWrite(dir, [], target);
    return { allowed: true };
  });
}

// The clock and confirmation come from a trusted operator, never a visitor.
// Return an approval only after durable write has completed.
export function reserveInStore(dir, { id, project, now, target } = {}) {
  if (!validTarget(target)) return deny('invalid-aws-target');
  return transaction(dir, () => {
    const records = readLedger(dir, now, target);
    if (records === null) return deny('aws-target-mismatch');
    const result = reserveDemo({ records, id, project, now });
    if (!result.allowed) return result;
    durableWrite(dir, result.records, target);
    return { allowed: true, reservation: result.reservation, remainingMinutes: result.remainingMinutes };
  });
}

/** Private status snapshot under the same exclusive transaction lock. */
export function statusInStore(dir, { now, target } = {}) {
  if (!validTarget(target)) return deny('invalid-aws-target');
  return transaction(dir, () => {
    const records = readLedger(dir, now, target);
    if (records === null) return deny('aws-target-mismatch');
    const date = new Date(now).toISOString().slice(0, 10);
    const count = records.filter(r =>
      new Date(r.reservedAt).toISOString().slice(0, 10) === date).length;
    const pending = records.find(r => r.status === 'reserved');
    return {
      allowed: true,
      dayUtc: date,
      dailyLimitMinutes: DAILY_LIMIT_MINUTES,
      reservedMinutes: count * RESERVATION_MINUTES,
      remainingMinutes: DAILY_LIMIT_MINUTES - count * RESERVATION_MINUTES,
      openReservation: pending ? { ...pending, overdue: now >= pending.deadline } : null,
    };
  });
}

// Verify the configured AWS target inside the same local transaction lock.
// External AWS actors are not serialized by this local lock.
export function closeVerifiedInStore(dir, { id, now, target } = {}, inspect = inspectAws) {
  if (!validTarget(target)) return deny('invalid-aws-target');
  return transaction(dir, () => {
    const records = readLedger(dir, now, target);
    if (records === null) return deny('aws-target-mismatch');
    if (!records.some(r => r.id === id && r.status === 'reserved'))
      return deny('no-open-reservation');
    let observation;
    try { observation = inspect(target); }
    catch { return deny('aws-query-failed'); }
    if (observation?.allowed !== true) return deny('aws-stop-verification-failed');
    if (observation.ec2State !== 'stopped') return deny('ec2-not-stopped');
    const result = closeDemo({ records, id, now, instanceStopped: true });
    if (!result.allowed) return result;
    durableWrite(dir, result.records, target);
    return { allowed: true, ec2State: 'stopped' };
  });
}

// Candidate transaction only. There is deliberately no default live watchdog
// observer, start adapter or CLI command. The caller must be trusted.
export function recordStartIntentInStore(dir, { id, target } = {}, { observe, clock = Date.now } = {}) {
  if (!validTarget(target)) return deny('invalid-aws-target');
  if (typeof observe !== 'function' || typeof clock !== 'function')
    return deny('start-observer-not-configured');
  return transaction(dir, () => {
    const before = clock();
    const records = readLedger(dir, before, target);
    if (records === null) return deny('aws-target-mismatch');
    const plan = planStart({ records, id, now: before, target });
    if (!plan.allowed) return plan;
    // Commit the attempt BEFORE the observer may create a watchdog.
    // Once this marker exists, even an ambiguous failure requires reconciliation.
    const prepared = records.map(r => r.id === id ? { ...r, preparationAt: before } : r);
    if (!validateLedger(prepared, before)) return deny('invalid-preparation-intent');
    durableWrite(dir, prepared, target);
    let observed;
    try { observed = observe(plan, target); }
    catch { return deny('start-observation-failed'); }
    const now = clock();
    if (!Number.isSafeInteger(now) || now < before)
      return deny('invalid-start-clock');
    const gate = checkStartPreflight({
      records, id, now, target,
      ec2: observed?.ec2,
      watchdog: observed?.watchdog,
      otherSchedulesCleared: observed?.otherSchedulesCleared,
    });
    if (!gate.allowed) return gate;
    const updated = prepared.map(r => r.id === id ? { ...r, startIntentAt: now } : r);
    if (!validateLedger(updated, now)) return deny('invalid-start-intent');
    durableWrite(dir, updated, target);
    return { allowed: true, requestId: id, startIntentAt: now,
      deadline: gate.deadline, stopAt: gate.stopAt, liveStartEnabled: false };
  });
}

// Candidate recovery transaction. No default live reconciliation observer
// exists. A trusted coordinator must verify all in-flight AWS work, not
// merely observe that a schedule is absent or that a deadline has passed.
export function reconcileStartInStore(dir, { id, target } = {}, { observe, clock = Date.now } = {}) {
  if (!validTarget(target)) return deny('invalid-aws-target');
  if (typeof observe !== 'function' || typeof clock !== 'function')
    return deny('reconciliation-observer-not-configured');
  return transaction(dir, () => {
    const before = clock();
    const records = readLedger(dir, before, target);
    if (records === null) return deny('aws-target-mismatch');
    const reservation = records.find(r => r.id === id && r.status === 'reserved');
    if (!reservation || !(Object.hasOwn(reservation, 'startIntentAt') || Object.hasOwn(reservation, 'preparationAt')))
      return deny('no-consumed-open-intent');
    if (before < reservation.deadline + RECONCILIATION_GRACE_MS)
      return deny('reconciliation-too-early');
    let evidence;
    try { evidence = observe({ ...reservation }, { ...target }); }
    catch { return deny('reconciliation-observation-failed'); }
    const now = clock();
    if (!Number.isSafeInteger(now) || now < before)
      return deny('invalid-reconciliation-clock');
    const result = reconcileDemo({ records, id, now, evidence });
    if (!result.allowed) return result;
    durableWrite(dir, result.records, target);
    return { allowed: true, requestId: id, reconciledAt: now, liveStartEnabled: false };
  });
}

// Integrated pilot simulation: a deliberately injected fake transport only.
// No default transport, live CLI command, automatic retries or AWS writes.
export function runDemoSimulationInStore(dir, { id, target, documentPin } = {}, { simulate, clock } = {}) {
  if (!validTarget(target)) return deny('invalid-aws-target');
  if (typeof simulate !== 'function' || typeof clock !== 'function')
    return deny('simulation-not-configured');
  return transaction(dir, () => {
    let last = clock();
    let records = readLedger(dir, last, target);
    if (records === null) return deny('aws-target-mismatch');
    const built = buildAwsStartCommands({ records, id, now: last, target, documentPin });
    if (!built.allowed) return built;
    const { plan, commands } = built;
    const initialRecords = records;
    const result = reason => ({ allowed: false, reason, liveStartEnabled: false });
    const tick = () => {
      const t = clock();
      if (!Number.isSafeInteger(t) || t < last) throw Error('invalid simulation clock');
      last = t;
      return t;
    };
    const persist = (patch, now) => {
      const next = records.map(r => r.id === id ? { ...r, ...patch } : r);
      if (!validateLedger(next, now)) throw Error('invalid journal transition');
      durableWrite(dir, next, target);
      records = next;
    };
    const query = args => simulate([...args]);
    const inspect = () => inspectAws(target, query);
    // Initial read-only checks; no external writes until preparation is durable.
    let listing, stopped;
    try {
      stopped = inspect();
      listing = query(commands.listWatchdogs);
    } catch { return result('initial-observation-failed'); }
    if (!stopped.allowed || stopped.ec2State !== 'stopped') return result('ec2-not-verified-stopped');
    if (!Array.isArray(listing?.Schedules) || listing.Schedules.length || listing.NextToken)
      return result('prior-watchdogs-unreconciled');
    const preparedAt = tick();
    if (!planStart({ records, id, now: preparedAt, target }).allowed)
      return result('insufficient-start-window');
    persist({ preparationAt: preparedAt }, preparedAt);
    let created, observed;
    try {
      created = query(commands.createWatchdog);
      observed = query(commands.getWatchdog);
      stopped = inspect();
    } catch { return result('watchdog-outcome-uncertain'); }
    if (!verifyCreatedWatchdog(plan, created, observed)) return result('watchdog-not-verified');
    const startAt = tick();
    const gate = checkStartPreflight({ records: initialRecords, id, now: startAt, target,
      ec2: stopped, watchdog: observed, otherSchedulesCleared: true });
    if (!gate.allowed) return gate;
    // Journal the only dispatch attempt before invoking the simulated operation.
    persist({ startIntentAt: startAt, ec2DispatchAt: startAt }, startAt);
    let started;
    try { started = query(commands.startInstance); }
    catch { return result('ec2-start-outcome-uncertain'); }
    if (!verifyStartResponse(target, started)) return result('ec2-start-outcome-uncertain');

    // Bounded polling for simulation, with no sleeps or retries of write calls.
    let online = false;
    for (let n = 0; n < 6; n++) {
      if (plan.stopAt - tick() < 6 * 60_000) break;
      const state = inspect();
      if (!state.allowed || !['pending', 'running'].includes(state.ec2State)) break;
      if (state.ec2State === 'running' && state.ssmOnline === true) { online = true; break; }
    }
    if (!online) return result('ssm-not-verified-online');
    const sendAt = tick();
    if (plan.stopAt - sendAt < 6 * 60_000) return result('insufficient-ssm-window');
    persist({ ssmDispatchAt: sendAt }, sendAt);
    let sent;
    try { sent = verifySentCommand({ target, documentPin, requestId: id, response: query(commands.sendDemoCommand) }); }
    catch { return result('ssm-send-outcome-uncertain'); }
    if (!sent.allowed) return result('ssm-send-outcome-uncertain');
    const commandId = sent.commandId;
    persist({ commandId }, tick());
    const invocation = buildInvocationQuery({ target, commandId });
    if (!invocation.allowed) return result('invalid-command-query');
    for (let n = 0; n < 6; n++) {
      if (tick() >= plan.stopAt) break;
      let response;
      try { response = query(invocation.args); } catch { return result('invocation-outcome-uncertain'); }
      const checked = verifyInvocation({ target, documentPin, commandId, response });
      if (checked.allowed) {
        const readyAt = tick();
        if (readyAt >= plan.stopAt) return result('readiness-window-expired');
        persist({ privateReadyAt: readyAt }, readyAt);
        return { allowed: true, requestId: id, commandId, simulatedPrivateReady: true, liveStartEnabled: false };
      }
      if (!['Pending', 'InProgress', 'Delayed'].includes(response?.Status)) break;
    }
    return result('private-demo-not-verified');
  });
}
