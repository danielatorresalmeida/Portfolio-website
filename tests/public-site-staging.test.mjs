import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isPublicPath, stagePublicFiles, IMMERSIVE_RUNTIME } from '../scripts/stage-public-site.mjs';

let temp, source, destination;
const required = ['index.html', 'home/index.html', 'resume-site-only/index.html', 'projects/opus/index.html', 'style.css', 'script.js', ...IMMERSIVE_RUNTIME];
beforeEach(() => {
  temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-pages-')));
  source = path.join(temp, 'source'); destination = path.join(temp, 'public');
  fs.mkdirSync(source);
});
afterEach(() => fs.rmSync(temp, { recursive: true, force: true }));
function put(relative) {
  const name = path.join(source, relative);
  fs.mkdirSync(path.dirname(name), { recursive: true });
  fs.writeFileSync(name, 'fixture');
}
describe('public Pages staging', () => {
  it('allows reviewed site routes and standard public metadata only', () => {
    for (const p of [...required, 'assets/logo.svg', 'resume/shared/cv.css', 'resume/variants/full-stack/index.html', '.nojekyll', 'CNAME', 'robots.txt'])
      expect(isPublicPath(p)).toBe(true);
    for (const p of ['ops/approval/private-ledger.mjs', 'docs/private-aws-pilot-runbook.md', 'tests/a.html',
      '.github/workflows/test.yml', 'demos/index.html', 'package.json', 'assets/.env', 'assets/reservations.json',
      'assets/private/key.json', 'assets/../index.html', '/index.html', 'assets/credentials.json', 'immersive/debug.json', 'journey/draft.html', 'resume/data/private.mjs'])
      expect(isPublicPath(p)).toBe(false);
  });
  it('copies only explicitly tracked public files and keeps draft route and private files out', () => {
    const excluded = ['ops/approval/private-ledger.mjs', 'docs/runbook.md', 'demos/index.html', 'assets/reservations.json'];
    const publicFiles = [...required, 'assets/logo.svg', 'CNAME'];
    for (const p of [...publicFiles, ...excluded, 'assets/untracked.png']) put(p);
    expect(stagePublicFiles(source, destination, [...publicFiles, ...excluded])).toBe(publicFiles.length);
    for (const p of publicFiles) expect(fs.existsSync(path.join(destination, p))).toBe(true);
    for (const p of [...excluded, 'assets/untracked.png']) expect(fs.existsSync(path.join(destination, p))).toBe(false);
  });
  it('rejects staging inside the checkout and refuses an existing output directory', () => {
    expect(() => stagePublicFiles(source, path.join(source, 'public'), [])).toThrow();
    fs.mkdirSync(destination);
    expect(() => stagePublicFiles(source, destination, [])).toThrow();
  });
  it('fails closed when a required route is missing', () => {
    put('index.html');
    expect(() => stagePublicFiles(source, destination, ['index.html'])).toThrow('Missing required');
  });
  it.skipIf(process.platform === 'win32')('rejects symlinked public assets', () => {
    for (const p of required) put(p);
    const external = path.join(temp, 'secret.png');
    fs.writeFileSync(external, 'not public');
    fs.mkdirSync(path.join(source, 'assets'));
    fs.symlinkSync(external, path.join(source, 'assets/leak.png'));
    expect(() => stagePublicFiles(source, destination, [...required, 'assets/leak.png'])).toThrow('symlinked');
  });
});
