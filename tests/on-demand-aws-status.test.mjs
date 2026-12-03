import { describe, expect, it } from 'vitest';
import { inspectAws } from '../ops/approval/aws-status.mjs';

const target = { account: '123456789012', instance: 'i-0123456789abcdef0', region: 'eu-north-1', profile: 'demo-operator' };
const identity = { Account: target.account, Arn: 'arn:aws:iam::123456789012:role/test' };
const ec2 = state => ({ Reservations: [{ OwnerId: target.account, Instances: [{ InstanceId: target.instance, State: { Name: state } }] }] });
const ssm = ping => ({ InstanceInformationList: [{ InstanceId: target.instance, PingStatus: ping }] });
function mock(...responses) {
  const calls = [];
  return { calls, read: args => { calls.push(args); if (!responses.length) throw Error('unexpected command'); return responses.shift(); } };
}
describe('read-only AWS inspection', () => {
  it('rejects invalid targets without running commands', () => {
    const m = mock();
    for (const bad of [{ profile: '--debug' }, { region: 'us-east-1' }, { instance: 'all' }, { account: '' }])
      expect(inspectAws({ ...target, ...bad }, m.read).reason).toBe('invalid-aws-target');
    expect(m.calls).toEqual([]);
  });
  it('rejects a different account before querying EC2', () => {
    const m = mock({ ...identity, Account: '000000000000' });
    expect(inspectAws(target, m.read).reason).toBe('unexpected-aws-account');
    expect(m.calls).toHaveLength(1);
  });
  it('recognizes stopped state without asking SSM or inferring readiness', () => {
    const m = mock(identity, ec2('stopped'));
    expect(inspectAws(target, m.read)).toEqual({ allowed: true, ec2State: 'stopped', ssmStatus: 'not-checked', ssmOnline: false });
    expect(m.calls.map(a => a.slice(0, 2))).toEqual([['sts', 'get-caller-identity'], ['ec2', 'describe-instances']]);
  });
  it('checks a running instance and only the specified managed node', () => {
    const m = mock(identity, ec2('running'), ssm('Online'));
    expect(inspectAws(target, m.read)).toEqual({ allowed: true, ec2State: 'running', ssmStatus: 'Online', ssmOnline: true });
    expect(m.calls[1]).toContain(target.instance);
    expect(m.calls[2].slice(0, 4)).toEqual(['ssm', 'describe-instance-information', '--filters', 'Key=InstanceIds,Values=' + target.instance]);
    for (const args of m.calls) {
      expect(args).toContain(target.profile);
      expect(args).toContain(target.region);
      expect(args).toContain('--no-cli-pager');
      expect(args).not.toContain('--no-verify-ssl');
    }
  });
  it('does not imply readiness for disconnected, missing or transitional instances', () => {
    for (const reply of [ssm('ConnectionLost'), ssm('Inactive'), { InstanceInformationList: [] }])
      expect(inspectAws(target, mock(identity, ec2('running'), reply).read).ssmOnline).toBe(false);
    for (const state of ['pending', 'stopping', 'shutting-down', 'terminated'])
      expect(inspectAws(target, mock(identity, ec2(state)).read).ssmOnline).toBe(false);
  });
  it('rejects mismatched instance ownership, identifiers and invalid responses', () => {
    const otherOwner = ec2('stopped'); otherOwner.Reservations[0].OwnerId = '000000000000';
    const otherId = ec2('stopped'); otherId.Reservations[0].Instances[0].InstanceId = 'i-00000000000000000';
    for (const response of [otherOwner, otherId, ec2('unknown'), { Reservations: [] }])
      expect(inspectAws(target, mock(identity, response).read).reason).toBe('unexpected-ec2-response');
    const otherNode = ssm('Online'); otherNode.InstanceInformationList[0].InstanceId = 'i-00000000000000000';
    expect(inspectAws(target, mock(identity, ec2('running'), otherNode).read).reason).toBe('unexpected-ssm-response');
    expect(inspectAws(target, mock(identity, ec2('running'), { ...ssm('Online'), NextToken: 'next' }).read).reason).toBe('unexpected-ssm-response');
  });
  it('fails closed without leaking AWS error details', () => {
    expect(inspectAws(target, () => { throw Error('sensitive test value'); })).toEqual({ allowed: false, reason: 'aws-query-failed' });
  });
});
