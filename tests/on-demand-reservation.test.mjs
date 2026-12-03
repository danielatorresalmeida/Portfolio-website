import { describe, expect, it } from 'vitest';
import { reserveDemo, closeDemo, DAILY_LIMIT_MINUTES, RESERVATION_MINUTES } from '../ops/approval/reservation-policy.mjs';

const start = Date.UTC(2026, 11, 3, 10);
const minute = 60_000;
const id = n => n.toString(16).padStart(32, '0');
const reserve = (records = [], n = 1, now = start, project = 'devflow') =>
  reserveDemo({ records, id: id(n), project, now });
const close = (records, n = 1, now = start, instanceStopped = true) =>
  closeDemo({ records, id: id(n), now, instanceStopped });

describe('offline approval reservation policy', () => {
  it('reserves 20 minutes including boot and shutdown without mutating input', () => {
    const records = Object.freeze([]);
    const result = reserve(records);
    expect(result.allowed).toBe(true);
    expect(result.remainingMinutes).toBe(100);
    expect(result.reservation.deadline - start).toBe(20 * minute);
    expect(records).toEqual([]);
  });
  it('rejects unknown and not-yet-enabled projects', () => {
    for (const project of ['opus', 'windops', 'unknown', '../devflow', 'DEVFLOW']) {
      expect(reserve([], 1, start, project).reason).toBe('unknown-project');
    }
  });
  it('requires an opaque request ID and a valid clock and ledger', () => {
    expect(reserveDemo({ records: [], id: 'email body', project: 'devflow', now: start }).reason).toBe('invalid-request');
    expect(reserveDemo({ id: id(1), project: 'devflow', now: start }).reason).toBe('invalid-ledger');
    expect(reserve([], 1, NaN).reason).toBe('invalid-ledger');
    expect(reserve([{ id: id(1) }], 2).reason).toBe('invalid-ledger');
  });
  it('rejects duplicate IDs even after the session closes or the day changes', () => {
    const opened = reserve();
    const closed = close(opened.records);
    expect(reserve(closed.records).reason).toBe('duplicate-request');
    expect(reserve(closed.records, 1, start + 24 * 60 * minute).reason).toBe('duplicate-request');
  });
  it('blocks new reservations while a previous one is unresolved, including after deadline', () => {
    const opened = reserve();
    expect(reserve(opened.records, 2).reason).toBe('unresolved-reservation');
    expect(reserve(opened.records, 2, start + 30 * minute).reason).toBe('unresolved-reservation');
    expect(reserve(opened.records, 2, start + 24 * 60 * minute).reason).toBe('unresolved-reservation');
  });
  it('requires confirmed EC2 stop to close and never refunds reservation time', () => {
    const opened = reserve();
    expect(close(opened.records, 1, start, false).reason).toBe('stop-not-confirmed');
    const closed = close(opened.records);
    expect(closed.allowed).toBe(true);
    expect(opened.records[0].status).toBe('reserved');
    expect(close(closed.records).reason).toBe('no-open-reservation');
    expect(reserve(closed.records, 2).remainingMinutes).toBe(80);
  });
  it('admits at most six reservations per UTC day and resets allowance the following day', () => {
    let records = [];
    expect(DAILY_LIMIT_MINUTES / RESERVATION_MINUTES).toBe(6);
    for (let n = 1; n <= 6; n++) {
      const now = start + (n - 1) * 20 * minute;
      const result = reserve(records, n, now);
      expect(result.allowed).toBe(true);
      expect(result.remainingMinutes).toBe(120 - n * 20);
      records = close(result.records, n, now).records;
    }
    expect(reserve(records, 7, start + 120 * minute).reason).toBe('daily-limit');
    expect(reserve(records, 7, start + 24 * 60 * minute).remainingMinutes).toBe(100);
  });
  it('blocks reservations crossing midnight UTC but permits an exact midnight deadline', () => {
    const midnight = Date.UTC(2026, 11, 4);
    expect(reserve([], 1, midnight - 19 * minute).reason).toBe('crosses-utc-day');
    expect(reserve([], 1, midnight - 20 * minute).allowed).toBe(true);
  });
  it('rejects a malformed or duplicate historical ledger and a regressed clock', () => {
    const opened = reserve();
    expect(reserve([...opened.records, ...opened.records], 2).reason).toBe('invalid-ledger');
    expect(reserve(opened.records, 2, start - 1).reason).toBe('invalid-ledger');
    expect(reserve([{ ...opened.reservation, deadline: start + minute }], 2).reason).toBe('invalid-ledger');
  });
});
