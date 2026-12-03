import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const document = JSON.parse(readFileSync(
  new URL('../ops/ssm/PortfolioStartDevFlowDemo.json', import.meta.url), 'utf8'
));
const step = document.mainSteps[0];
const commands = step.inputs.runCommand;

describe('restricted DevFlow SSM command', () => {
  it('uses a single Linux command step without caller-controlled parameters', () => {
    expect(document.schemaVersion).toBe('2.2');
    expect(document.parameters).toBeUndefined();
    expect(document.mainSteps).toHaveLength(1);
    expect(step.action).toBe('aws:runShellScript');
    expect(step.precondition).toEqual({ StringEquals: ['platformType', 'Linux'] });
    expect(step.inputs.timeoutSeconds).toBe('300');
    expect(JSON.stringify(document)).not.toContain('{{');
  });
  it('fails closed before attempting the fixed project start', () => {
    expect(commands.slice(0, 9)).toEqual([
      'set -eu',
      'test -x /usr/local/sbin/portfolio-demo-control',
      'test ! -e /etc/portfolio-demo/maintenance',
      'systemctl is-active --quiet docker.service',
      'mountpoint -q /mnt/devflow-pgdata',
      'mountpoint -q /var/lib/docker/volumes/devflow-demo-staging_pgdata/_data',
      'test /mnt/devflow-pgdata/pgdata -ef /var/lib/docker/volumes/devflow-demo-staging_pgdata/_data',
      'test "$(systemctl show devflow-demo.service -p ActiveState --value)" = inactive',
      '/usr/local/sbin/portfolio-demo-control start devflow',
    ]);
  });
  it('requires both safety timers before reporting private readiness', () => {
    expect(commands.slice(9)).toEqual([
      'systemctl is-active --quiet devflow-demo.service',
      'systemctl is-active --quiet portfolio-demo-expiry@devflow-demo.timer',
      'systemctl is-active --quiet portfolio-host-idle.timer',
      'systemctl list-timers --all --no-pager portfolio-demo-expiry@devflow-demo.timer portfolio-host-idle.timer',
      'echo PRIVATE_DEMO_READY',
    ]);
  });
});
