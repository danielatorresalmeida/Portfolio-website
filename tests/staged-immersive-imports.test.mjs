import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { IMMERSIVE_RUNTIME, isPublicPath } from '../scripts/stage-public-site.mjs';

describe('reviewed immersive runtime', () => {
  it('includes both reading routes and the shared public profile module', () => {
    for (const p of ['immersive/index.html','journey/index.html','resume/data/base.mjs'])
      expect(IMMERSIVE_RUNTIME).toContain(p);
  });
  it('includes every relative static or literal dynamic import used by the reviewed modules', () => {
    for (const file of IMMERSIVE_RUNTIME.filter(p => p.endsWith('.mjs'))) {
      const source = fs.readFileSync(file, 'utf8');
      const imports = [...source.matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)['"](\.[^'"]+)['"]/g)];
      for (const [, specifier] of imports) {
        const dependency = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
        expect(IMMERSIVE_RUNTIME, file + ' imports ' + dependency).toContain(dependency);
        expect(isPublicPath(dependency)).toBe(true);
        expect(fs.existsSync(dependency)).toBe(true);
      }
    }
  });
  it('does not open entire draft or profile-data directories to publication', () => {
    for (const p of ['demos/index.html','immersive/debug.json','journey/draft.html','resume/data/private.mjs','ops/approval/private-ledger.mjs'])
      expect(isPublicPath(p)).toBe(false);
  });
});
