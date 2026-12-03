// Offline start preflight and independent watchdog request candidate.
// No AWS calls, no scheduler creation, no EC2 start. The operator must not
// treat a successful plan or readback as proof of delivery or stop.
import { validTarget } from './aws-status.mjs';
import { validateLedger } from './reservation-policy.mjs';

const MINUTE = 60_000;
const GROUP = 'portfolio-demo-watchdogs';
const ROLE = 'PortfolioDemoWatchdogStopRole';
const STOP_API = 'arn:aws:scheduler:::aws-sdk:ec2:stopInstances';
const deny = reason => ({ allowed: false, reason });
const timeString = ms => new Date(ms).toISOString().slice(0, 19);

/**
 * Input must come from the trusted, identity-bound private ledger and clock.
 * Schedule the normal EC2 stop request early: Scheduler minute precision
 * plus shutdown latency mean a deadline is not a guaranteed hard cap.
 */
export function planStart({ records, id, now, target } = {}) {
  if (!validTarget(target)) return deny('invalid-aws-target');
  if (!validateLedger(records, now)) return deny('invalid-ledger');
  const reservation = records.find(r => r.id === id && r.status === 'reserved');
  if (!reservation || reservation.project !== 'devflow') return deny('no-approved-reservation');
  if (Object.hasOwn(reservation, 'startIntentAt')) return deny('start-intent-already-recorded');
  if (Object.hasOwn(reservation, 'preparationAt')) return deny('preparation-already-recorded');
  const stopAt = Math.floor(reservation.deadline / MINUTE) * MINUTE - 2 * MINUTE;
  // Do not initiate a new boot with too little time left.
  if (now >= reservation.deadline || stopAt - now < 16 * MINUTE)
    return deny('insufficient-start-window');
  const name = 'demo-stop-' + reservation.id;
  const schedule = {
    Name: name,
    GroupName: GROUP,
    ClientToken: reservation.id,
    ScheduleExpression: 'at(' + timeString(stopAt) + ')',
    ScheduleExpressionTimezone: 'UTC',
    FlexibleTimeWindow: { Mode: 'OFF' },
    State: 'ENABLED',
    ActionAfterCompletion: 'NONE',
    Target: {
      Arn: STOP_API,
      RoleArn: 'arn:aws:iam::' + target.account + ':role/' + ROLE,
      Input: JSON.stringify({ InstanceIds: [target.instance] }),
      RetryPolicy: { MaximumEventAgeInSeconds: 60, MaximumRetryAttempts: 0 },
    },
  };
  return { allowed: true, requestId: id, stopAt, deadline: reservation.deadline,
    schedule, expectedArn: 'arn:aws:scheduler:' + target.region + ':' + target.account + ':schedule/' + GROUP + '/' + name };
}

// Compare the GetSchedule response with the plan. A matching readback does
// NOT establish IAM effectiveness, delivery, or the absence of other schedules.
export function verifyWatchdog(plan, observed) {
  if (plan?.allowed !== true || !observed) return false;
  const s = plan.schedule, t = observed.Target;
  let input;
  try { input = JSON.parse(t?.Input); } catch { return false; }
  return observed.Arn === plan.expectedArn &&
    observed.Name === s.Name && observed.GroupName === s.GroupName &&
    observed.ScheduleExpression === s.ScheduleExpression &&
    observed.ScheduleExpressionTimezone === 'UTC' &&
    observed.State === 'ENABLED' && observed.ActionAfterCompletion === 'NONE' &&
    observed.FlexibleTimeWindow?.Mode === 'OFF' &&
    observed.StartDate == null && observed.EndDate == null &&
    t?.Arn === STOP_API && t.RoleArn === s.Target.RoleArn &&
    t.RetryPolicy?.MaximumEventAgeInSeconds === 60 &&
    t.RetryPolicy?.MaximumRetryAttempts === 0 &&
    Object.keys(input || {}).join(',') === 'InstanceIds' &&
    Array.isArray(input.InstanceIds) && input.InstanceIds.length === 1 &&
    input.InstanceIds[0] === JSON.parse(s.Target.Input).InstanceIds[0];
}

/**
 * Candidate preflight, not authorization or an executable start command.
 * Caller must fetch fresh independent observations inside a durable,
 * single-use start transaction. No request may reuse a prior watchdog.
 */
export function checkStartPreflight({ records, id, now, target, ec2, watchdog, otherSchedulesCleared } = {}) {
  const plan = planStart({ records, id, now, target });
  if (!plan.allowed) return plan;
  if (ec2?.allowed !== true || ec2.ec2State !== 'stopped') return deny('ec2-not-verified-stopped');
  if (otherSchedulesCleared !== true) return deny('prior-watchdogs-unreconciled');
  if (!verifyWatchdog(plan, watchdog)) return deny('watchdog-not-verified');
  return { allowed: true, requestId: id, deadline: plan.deadline, stopAt: plan.stopAt,
    next: 'record-single-use-start-intent', liveStartEnabled: false };
}
