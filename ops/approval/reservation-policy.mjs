// Offline approval policy. No AWS calls, persistence or credentials.
// A trusted operator/store must serialize read -> reserve -> durable write
// BEFORE any EC2 start. Reservations are not a measured runtime cap.
export const DAILY_LIMIT_MINUTES = 120;
export const RESERVATION_MINUTES = 20;
export const ENABLED_PROJECTS = Object.freeze(['devflow']);
const MINUTE = 60_000;
const REQUEST_ID = /^[a-f0-9]{32}$/;
const day = ms => new Date(ms).toISOString().slice(0, 10);
const validTime = n => Number.isSafeInteger(n) && n >= 0 && n <= 8_640_000_000_000_000;
const statuses = new Set(['reserved', 'closed']);
const deny = reason => ({ allowed: false, reason });

export function validateLedger(records, now) {
  if (!validTime(now) || !Array.isArray(records)) return false;
  const counts = new Map();
  let open = 0;
  const ids = new Set();
  for (const r of records) {
    if (!r || typeof r !== 'object' ||
        typeof r.id !== 'string' || !REQUEST_ID.test(r.id) || ids.has(r.id) ||
        !ENABLED_PROJECTS.includes(r.project) || !statuses.has(r.status) ||
        !validTime(r.reservedAt) || !validTime(r.deadline) ||
        r.reservedAt > now ||
        r.deadline - r.reservedAt !== RESERVATION_MINUTES * MINUTE ||
        day(r.reservedAt) !== day(r.deadline - 1)) return false;
    const keys = Object.keys(r).sort().join(',');
    if (keys !== 'deadline,id,project,reservedAt,status' &&
        keys !== 'deadline,id,project,reservedAt,startIntentAt,status') return false;
    if (Object.hasOwn(r, 'startIntentAt')) {
      const stopAt = Math.floor(r.deadline / MINUTE) * MINUTE - 2 * MINUTE;
      if (!validTime(r.startIntentAt) || r.startIntentAt < r.reservedAt ||
          r.startIntentAt > now || stopAt - r.startIntentAt < 16 * MINUTE) return false;
    }
    if (r.status === 'reserved' && ++open > 1) return false;
    const date = day(r.reservedAt);
    const count = (counts.get(date) || 0) + 1;
    if (count * RESERVATION_MINUTES > DAILY_LIMIT_MINUTES) return false;
    counts.set(date, count);
    ids.add(r.id);
  }
  return true;
}

/**
 * Evaluate an explicitly operator-approved request.
 * now is supplied by a trusted server/operator clock, not a visitor.
 * Closed records continue to consume that day's full reservation.
 * Keep historical request IDs to prevent replay.
 */
export function reserveDemo({ records, id, project, now } = {}) {
  if (!validTime(now) || !validateLedger(records, now)) return deny('invalid-ledger');
  if (typeof id !== 'string' || !REQUEST_ID.test(id)) return deny('invalid-request');
  if (!ENABLED_PROJECTS.includes(project)) return deny('unknown-project');
  if (records.some(r => r.id === id)) return deny('duplicate-request');
  // Expiry alone cannot prove the instance stopped. Require reconciliation.
  if (records.some(r => r.status === 'reserved')) return deny('unresolved-reservation');
  const deadline = now + RESERVATION_MINUTES * MINUTE;
  if (!validTime(deadline) || day(now) !== day(deadline - 1)) return deny('crosses-utc-day');
  const used = records.filter(r => day(r.reservedAt) === day(now)).length * RESERVATION_MINUTES;
  if (used + RESERVATION_MINUTES > DAILY_LIMIT_MINUTES) return deny('daily-limit');
  const reservation = { id, project, reservedAt: now, deadline, status: 'reserved' };
  return {
    allowed: true,
    reservation,
    remainingMinutes: DAILY_LIMIT_MINUTES - used - RESERVATION_MINUTES,
    records: [...records, reservation],
  };
}

/**
 * Record operator-confirmed closure only after independent verification that
 * EC2 is stopped. The caller must actually verify AWS; this is not a probe.
 * A late closure does not refund time or erase evidence.
 */
export function closeDemo({ records, id, now, instanceStopped } = {}) {
  if (!validTime(now) || !validateLedger(records, now)) return deny('invalid-ledger');
  if (instanceStopped !== true) return deny('stop-not-confirmed');
  const reservation = records.find(r => r.id === id && r.status === 'reserved');
  if (!reservation) return deny('no-open-reservation');
  // Until watchdog reconciliation exists, never release a consumed start intent.
  if (Object.hasOwn(reservation, 'startIntentAt')) return deny('start-intent-reconciliation-required');
  return { allowed: true, records: records.map(r => r.id === id ? { ...r, status: 'closed' } : r) };
}
