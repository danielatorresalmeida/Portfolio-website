import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const workflow = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');

describe('Pages deployment workflow source contract', () => {
  it('requires successful push validation from this repository and main', () => {
    expect(workflow).toContain("github.event.workflow_run.conclusion == 'success'");
    expect(workflow).toContain("github.event.workflow_run.event == 'push'");
    expect(workflow).toContain("github.event.workflow_run.head_branch == 'main'");
    expect(workflow).toContain('github.event.workflow_run.head_repository.full_name == github.repository');
    expect(workflow).not.toMatch(/^\s*pull_request_target\s*:/m);
  });

  it('checks the exact validated revision and current main before staging and again before publication', () => {
    expect(workflow).toContain('test "$(git rev-parse HEAD)" = "$DEPLOY_SHA"');
    const guard = 'test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$DEPLOY_SHA"';
    const first = workflow.indexOf(guard);
    const second = workflow.lastIndexOf(guard);
    expect(first).toBeGreaterThan(-1);
    expect(first).toBeLessThan(workflow.indexOf('node scripts/stage-public-site.mjs'));
    expect(second).toBeGreaterThan(workflow.indexOf('uses: actions/upload-pages-artifact'));
    expect(second).toBeLessThan(workflow.indexOf('uses: actions/deploy-pages'));
    expect(second).toBeGreaterThan(first);
  });

  it('uploads the staged public directory rather than the checkout', () => {
    expect(workflow).toContain('path: ${{ runner.temp }}/portfolio-public');
    expect(workflow).toContain('node-version: 24');
  });
});
