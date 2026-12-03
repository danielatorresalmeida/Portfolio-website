import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

const markup = readFileSync(new URL('../immersive/index.html', import.meta.url), 'utf8');
const doc = new JSDOM(markup).window.document;
const world = readFileSync(new URL('../immersive/world.mjs', import.meta.url), 'utf8');

describe('immersive accessibility contract', () => {
  it('keeps a native reading route and a keyboard-focusable skip target without WebGL', () => {
    expect(doc.querySelector('.skip').getAttribute('href')).toBe('#content');
    expect(doc.querySelector('#content').getAttribute('tabindex')).toBe('-1');
    expect(doc.querySelector('#reading-toggle').getAttribute('href')).toBe('../journey/');
    expect(doc.querySelector('#fallback').hidden).toBe(false);
    const journey = new JSDOM(readFileSync(new URL('../journey/index.html', import.meta.url), 'utf8')).window.document;
    for (const link of doc.querySelectorAll('#fallback nav a')) {
      const id = link.getAttribute('href').split('#')[1];
      expect(journey.getElementById(id)?.textContent.trim()).toBeTruthy();
    }
  });
  it('provides paired translations for fallback navigation and accessible landmarks', () => {
    for (const link of doc.querySelectorAll('#fallback nav a, .skip')) {
      expect(link.dataset.en).toBeTruthy();
      expect(link.dataset.pt).toBeTruthy();
    }
    for (const el of doc.querySelectorAll('.hud nav, #experience, .world-top, #landmarks, #fallback nav')) {
      expect(el.dataset.ariaEn).toBeTruthy();
      expect(el.dataset.ariaPt).toBeTruthy();
    }
    expect(world).toContain("tr(el.dataset.ariaEn,el.dataset.ariaPt)");
  });
  it('retains explicit rotate, zoom, exit and reading-view controls', () => {
    for (const id of ['left','right','zoom-out','zoom-in','exit','return-world','overview']) {
      const control = doc.getElementById(id);
      expect(control.tagName).toBe('BUTTON');
      expect(control.type).toBe('button');
      expect(control.getAttribute('aria-label') || control.textContent.trim()).toBeTruthy();
    }
  });
});
