import { describe, expect, it } from 'vitest';
import { buildIamPolicies } from '../ops/iam/policy-plan.mjs';

const target = { account: '123456789012', instance: 'i-0123456789abcdef0', region: 'eu-north-1', profile: 'test' };
const result = buildIamPolicies(target);
const ec2 = 'arn:aws:ec2:eu-north-1:123456789012:instance/i-0123456789abcdef0';
const document = 'arn:aws:ssm:eu-north-1:123456789012:document/PortfolioStartDevFlowDemo';
const schedules = 'arn:aws:scheduler:eu-north-1:123456789012:schedule/portfolio-demo-watchdogs/demo-stop-*';
const group = 'arn:aws:scheduler:eu-north-1:123456789012:schedule-group/portfolio-demo-watchdogs';
const role = 'arn:aws:iam::123456789012:role/PortfolioDemoWatchdogStopRole';
const actions = p => p.Statement.flatMap(s => s.Action);
const statement = (p, action) => p.Statement.find(s => s.Action.includes(action));

describe('offline IAM policy plan', () => {
  it('rejects invalid targets and never enables live activation', () => {
    expect(result.allowed).toBe(true);
    expect(result.liveActivationEnabled).toBe(false);
    for (const bad of [null, { ...target, account: '*' }, { ...target, instance: 'i-*' },
      { ...target, region: 'us-east-1' }, { ...target, profile: '--debug' }])
      expect(buildIamPolicies(bad)).toEqual({ allowed: false, reason: 'invalid-aws-target' });
  });
  it('keeps the read-only policy separate from cloud writes', () => {
    expect(actions(result.readOnly).sort()).toEqual(['ec2:DescribeInstances', 'ssm:DescribeInstanceInformation']);
    expect(result.readOnly.Statement[0]).toMatchObject({ Resource: '*', Condition: { StringEquals: { 'aws:RequestedRegion': target.region } } });
  });
  it('restricts start and SSM dispatch to the bound instance and fixed document', () => {
    expect(statement(result.operator, 'ec2:StartInstances').Resource).toBe(ec2);
    expect(statement(result.operator, 'ssm:SendCommand').Resource).toEqual([document, ec2]);
    expect(statement(result.operator, 'ssm:GetDocument').Resource).toBe(document);
    expect(statement(result.operator, 'scheduler:CreateSchedule').Resource).toBe(schedules);
    expect(statement(result.operator, 'scheduler:GetSchedule').Resource).toBe(schedules);
  });
  it('only permits passing the dedicated role to the scheduler service', () => {
    expect(statement(result.operator, 'iam:PassRole')).toMatchObject({
      Resource: role, Condition: { StringEquals: { 'iam:PassedToService': 'scheduler.amazonaws.com' } },
    });
  });
  it('limits the watchdog to stopping the bound instance and restricts its trust', () => {
    expect(result.watchdog.Statement).toHaveLength(1);
    expect(actions(result.watchdog)).toEqual(['ec2:StopInstances']);
    expect(result.watchdog.Statement[0].Resource).toBe(ec2);
    expect(result.watchdogTrust.Statement).toEqual([{
      Sid: 'TrustOnlyDedicatedSchedulerGroup', Effect: 'Allow',
      Principal: { Service: 'scheduler.amazonaws.com' }, Action: 'sts:AssumeRole',
      Condition: { StringEquals: { 'aws:SourceAccount': target.account }, ArnEquals: { 'aws:SourceArn': group } },
    }]);
  });
  it('does not grant broad actions, wildcard writes, role changes or destructive lifecycle operations', () => {
    for (const p of [result.readOnly, result.operator, result.watchdog]) {
      expect(p.Version).toBe('2012-10-17');
      for (const s of p.Statement) {
        expect(s.Effect).toBe('Allow');
        expect(s.Action.every(a => !a.includes('*'))).toBe(true);
        if (s.Resource === '*') expect(s.Action.every(a => /:(Describe|GetCommandInvocation|ListSchedules)/.test(a))).toBe(true);
        if (!s.Action.includes('iam:PassRole')) expect(s.Condition.StringEquals['aws:RequestedRegion']).toBe(target.region);
      }
    }
    for (const forbidden of ['ec2:TerminateInstances', 'ec2:RunInstances', 'ec2:StopInstances',
      'iam:CreateRole', 'iam:AttachRolePolicy', 'ssm:StartSession', 'ssm:UpdateDocument',
      'scheduler:UpdateSchedule', 'scheduler:DeleteSchedule', 'scheduler:CreateScheduleGroup'])
      expect(actions(result.operator)).not.toContain(forbidden);
  });
});
