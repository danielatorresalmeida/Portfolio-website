import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { describe, it, expect } from 'vitest';
import { variants } from '../../resume/variants/config.mjs';
import { cvPage } from '../../resume/render.mjs';
import { archivedRoutes, archivedVariantIds, activeVariantIds, redirectPage } from '../../resume/archived-routes.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
describe('Archived candidature routes', () => {
  it('keeps the master active and every retired model available for future tailoring', () => {
    expect(activeVariantIds(variants)).toEqual(['master']);
    expect(archivedVariantIds).toHaveLength(7);
    for (const id of archivedVariantIds) {
      expect(variants[id]).toBeDefined();
      const dom = new JSDOM(cvPage(id, variants[id]));
      try {
        const data = JSON.parse(dom.window.document.getElementById('cv-data').textContent);
        expect(data.contents.en).toBeTruthy();
        expect(data.contents['pt-PT']).toBeTruthy();
      } finally { dom.window.close(); }
    }
  });
  it('serves deterministic, noindex redirects with real local fallback links and no CV payload', () => {
    expect(Object.keys(archivedRoutes)).toHaveLength(24);
    for (const [source,target] of Object.entries(archivedRoutes)) {
      const html = fs.readFileSync(path.join(root,source),'utf8');
      expect(html).toBe(redirectPage(source,target));
      expect(fs.existsSync(path.join(root,target))).toBe(true);
      const dom = new JSDOM(html);
      try {
        const doc=dom.window.document;
        const href=doc.querySelector('a[href]').getAttribute('href');
        expect(path.posix.normalize(path.posix.join(path.posix.dirname(source),href))).toBe(target);
        expect(doc.querySelector('meta[name="robots"]').content).toBe('noindex,nofollow');
        expect(doc.querySelector('meta[http-equiv="refresh"]').content).toBe('0; url='+href);
        expect(doc.querySelector('#cv-data')).toBeNull();
        expect(doc.querySelector('script')).toBeNull();
      } finally { dom.window.close(); }
    }
  });
});
