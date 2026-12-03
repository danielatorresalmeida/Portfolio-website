// Offline IAM policy generator. No credentials, role creation or AWS calls.
import { validTarget } from '../approval/aws-status.mjs';

const VERSION = '2012-10-17';
const GROUP = 'portfolio-demo-watchdogs';
const ROLE = 'PortfolioDemoWatchdogStopRole';
const DOCUMENT = 'PortfolioStartDevFlowDemo';
const policy = Statement => ({ Version: VERSION, Statement });
const allow = (Sid, Action, Resource, Condition) =>
  ({ Sid, Effect: 'Allow', Action, Resource, ...(Condition ? { Condition } : {}) });

export function buildIamPolicies(target) {
  if (!validTarget(target)) return { allowed: false, reason: 'invalid-aws-target' };
  const { account, region, instance } = target;
  const ec2 = 'arn:aws:ec2:' + region + ':' + account + ':instance/' + instance;
  const document = 'arn:aws:ssm:' + region + ':' + account + ':document/' + DOCUMENT;
  const scheduleGroup = 'arn:aws:scheduler:' + region + ':' + account + ':schedule-group/' + GROUP;
  const schedules = 'arn:aws:scheduler:' + region + ':' + account + ':schedule/' + GROUP + '/demo-stop-*';
  const role = 'arn:aws:iam::' + account + ':role/' + ROLE;
  const regional = { StringEquals: { 'aws:RequestedRegion': region } };
  const readOnly = policy([
    allow('RegionalRead', ['ec2:DescribeInstances', 'ssm:DescribeInstanceInformation'], '*', regional),
  ]);
  const operator = policy([
    ...readOnly.Statement,
    allow('ReadOperationStatus', ['ssm:GetCommandInvocation', 'scheduler:ListSchedules'], '*', regional),
    allow('InspectFixedDocument', ['ssm:DescribeDocument', 'ssm:GetDocument'], document, regional),
    allow('StartOnlyBoundInstance', ['ec2:StartInstances'], ec2, regional),
    allow('SendOnlyFixedDocumentToBoundInstance', ['ssm:SendCommand'], [document, ec2], regional),
    allow('PrepareWatchdogsInDedicatedGroup', ['scheduler:CreateSchedule', 'scheduler:GetSchedule'], schedules, regional),
    allow('PassOnlyWatchdogRoleToScheduler', ['iam:PassRole'], role,
      { StringEquals: { 'iam:PassedToService': 'scheduler.amazonaws.com' } }),
  ]);
  const watchdog = policy([
    allow('StopOnlyBoundInstance', ['ec2:StopInstances'], ec2, regional),
  ]);
  const watchdogTrust = policy([{
    Sid: 'TrustOnlyDedicatedSchedulerGroup',
    Effect: 'Allow',
    Principal: { Service: 'scheduler.amazonaws.com' },
    Action: 'sts:AssumeRole',
    Condition: {
      StringEquals: { 'aws:SourceAccount': account },
      ArnEquals: { 'aws:SourceArn': scheduleGroup },
    },
  }]);
  // Use with a separate dedicated operator role and reviewed trust policy.
  // Additional attached policies must not silently widen this grant.
  return { allowed: true, liveActivationEnabled: false, readOnly, operator, watchdog, watchdogTrust };
}
