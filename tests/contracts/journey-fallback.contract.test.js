import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

describe('Journey static fallback', () => {
  it('provides seven bilingual chapters without JavaScript', () => {
    const html = fs.readFileSync(
      new URL('../../journey/index.html', import.meta.url),
      'utf8'
    );

    const dom = new JSDOM(html);
    const document = dom.window.document;
    const sections = [...document.querySelectorAll('#chapter-list > section')];

    expect(sections.map(s => s.id)).toEqual(
      ['music', 'logic', 'interfaces', 'interaction', 'backend', 'opus', 'next']
    );

    for (const section of sections) {
      expect(section.querySelector('h3').textContent.trim()).toBeTruthy();
      expect(section.querySelector('h3 [lang="pt-PT"]').textContent.trim()).toBeTruthy();
      expect(section.querySelector('p[lang="en"]').textContent.trim()).toBeTruthy();
      expect(section.querySelector('p[lang="pt-PT"]').textContent.trim()).toBeTruthy();
    }

    dom.window.close();
  });
});
