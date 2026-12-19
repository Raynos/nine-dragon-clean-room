// The start of the game as a phone gets it: the title is in the page itself, light enough to be there at once; the
// settings believe nothing they read back; no two buttons of any kit touch, on any of the screens we check.
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { STEPS } from '../src/ui/cover';
import { DEFAULTS, readSettings } from '../src/ui/settings';
import { thumbLayout, type ThumbAction } from '../src/ui/thumbs';

const root = join(import.meta.dirname, '..');
it('the title needs no script: its words, its bar and its picture are in the page, and the picture is small', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8'), body = html.slice(html.indexOf('<body>'));
  expect(body.indexOf('id="title"')).toBeLessThan(body.indexOf('type="module"'));
  expect(body).toContain('九龍城');
  expect(body).toContain('role="progressbar"');
  expect(html.length).toBeLessThan(16_000);
  expect(statSync(join(root, 'src/ui/title.webp')).size).toBeLessThan(200_000);
});
it('the bar only ever goes forward', () => {
  const at = Object.values(STEPS).map(([n]) => n);
  expect(at).toEqual([...at].sort((a, b) => a - b));
  expect(at[at.length - 1]).toBeLessThan(1);
});
it('settings: nothing kept is believed until it is checked', () => {
  expect(readSettings(null)).toEqual(DEFAULTS);
  expect(readSettings('not json')).toEqual(DEFAULTS);
  expect(readSettings('{"master":9,"turn":"fast","shake":null,"invert":true,"picture":"film","words":0}')).toEqual({ ...DEFAULTS, master: 1, invert: true, words: 0.9 });
});
it.each([[402, 874, 59, 34], [402, 714, 0, 0], [320, 568, 0, 0], [874, 402, 0, 21], [667, 331, 0, 0]])('at %i by %i no two buttons that can be out together touch', (w, h, top, bottom) => {
  const side = w > h ? 59 : 0, { buttons, rest } = thumbLayout(w, h, { top, bottom, left: side, right: side });
  const kits: ThumbAction[][] = [['jump', 'dodge', 'grapple', 'attack', 'holster', 'nextMelee'], ['jump', 'dodge', 'grapple', 'fire', 'aim', 'holster']];
  for (const kit of kits) for (const a of kit) {
    const p = buttons[a];
    expect(p.r * 2, a).toBeGreaterThanOrEqual(44);
    expect(Math.hypot(p.x - rest.x, p.y - rest.y) - p.r - rest.r, `${a} and the stick`).toBeGreaterThan(0);
    for (const b of kit) if (a < b) expect(Math.hypot(p.x - buttons[b].x, p.y - buttons[b].y) - p.r - buttons[b].r, `${a} and ${b}`).toBeGreaterThan(2);
  }
});
