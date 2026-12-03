import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
const doc = new JSDOM(readFileSync(new URL('../demos/index.html', import.meta.url), 'utf8')).window.document;
const projects = ['DevFlow Hub', 'OPUS', 'WindOps API'];
describe('bilingual draft demo requests', () => {
  it('has a keyboard skip link and both language sections', () => {
    expect(doc.querySelector('a.skip-link').getAttribute('href')).toBe('#content');
    expect(doc.querySelector('main#content')).not.toBeNull();
    expect(doc.querySelector('#en').lang).toBe('en');
    expect(doc.querySelector('#pt').lang).toBe('pt-PT');
  });
  it('offers the same three email-only requests in each language', () => {
    for (const language of ['en', 'pt']) {
      const cards = [...doc.querySelectorAll('#' + language + ' article')];
      expect(cards).toHaveLength(3);
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i], title = doc.getElementById(card.getAttribute('aria-labelledby'));
        expect(title.textContent).toBe(projects[i]);
        const link = card.querySelector('a.request');
        const uri = new URL(link.getAttribute('href'));
        expect(uri.protocol).toBe('mailto:');
        expect(uri.pathname).toBe('careers@torresalmeida.com');
        expect(uri.searchParams.get('subject')).toBe('[Demo request] ' + projects[i]);
        expect(uri.searchParams.get('body')).toContain(projects[i]);
      }
    }
  });
  it('makes lack of public access and manual email sending explicit', () => {
    expect(doc.querySelector('#en').textContent).toContain('does not start the server');
    expect(doc.querySelector('#pt').textContent).toContain('não liga o servidor');
    expect(doc.querySelector('#en').textContent).toContain('still need to send');
    expect(doc.querySelector('#pt').textContent).toContain('ainda tens de enviar');
    expect(doc.querySelectorAll('script, form, iframe')).toHaveLength(0);
    expect(doc.querySelector('meta[name=robots]').content).toContain('noindex');
  });
});
