// The names of the signs over things in the picture: where two would touch, the nearer keeps its name and the other shows only its drawing.
import { expect, it } from 'vitest';
import { lower, mayName, slid, type Hung } from '../../src/mmo/hud/signs';

const sign = (name: string, x: number, more: Partial<Hung> = {}): Hung => ({ x, y: 300, scale: 1, name, art: 34, had: true, ...more });
it('leaves the name to the nearer of two that would touch, and both to those that do not', () => {
  expect(mayName([sign('Dice table', 600), sign('Three cards', 640)])).toEqual([true, false]);
  expect(mayName([sign('Three cards', 640), sign('Dice table', 600)])).toEqual([true, false]);
  expect(mayName([sign('Dice table', 600), sign('Three cards', 760)])).toEqual([true, true]);
  expect(mayName([sign('Dice table', 600), sign('Three cards', 640, { y: 220 })])).toEqual([true, true]);
});
it('keeps a name off the drawing of a nearer one, but a nameless one takes no more room than its drawing', () => {
  expect(mayName([sign('', 600, { y: 262 }), sign('Three cards', 640)])).toEqual([false, false]);
  expect(mayName([sign('', 600), sign('Three cards', 640)])).toEqual([false, true]);
});
it('gives a third its name where the second lost it', () => {
  expect(mayName([sign('Dice table', 600), sign('Three cards', 660), sign('Tea cart', 720)])).toEqual([true, false, true]);
});
it('does not flicker: a name that is away comes back only with room to spare', () => {
  const at = (x: number, had: boolean): boolean => mayName([sign('Dice table', 600), sign('Three cards', x, { had })])[1]!;
  expect([at(688, true), at(688, false), at(700, false)]).toEqual([true, false, true]);
});
it('keeps what a passer-by says off the box with his goals: right under it, and elsewhere where it was', () => {
  const box = { left: 512, bottom: 152 }; // (a phone held across, 24 December 2026: "Will I get that cleaver back?" lay over the goal)
  expect(lower(494, 150, 130, 56, box)).toBe(214); expect(lower(300, 150, 130, 56, box)).toBe(150); expect(lower(494, 260, 130, 56, box)).toBe(260); expect(lower(494, 150, 130, 56, null)).toBe(150);
});
it('keeps a name whole in the picture beside a sign at its edge, and over the sign everywhere else', () => {
  const half = 'The Odds'.length * 4; expect(slid(195, 'The Odds', 1, 390)).toBe(0);
  for (const x of [-15, 0, 28, 380, 405]) { const at = x + slid(x, 'The Odds', 1, 390); expect(at - half).toBeGreaterThanOrEqual(0); expect(at + half).toBeLessThanOrEqual(390); }
  // (one that has moved over takes its room there)
  expect(mayName([sign('Tea cart', 80), sign('The Odds', 0)])).toEqual([true, true]); expect(mayName([sign('Tea cart', 80), sign('The Odds', 0, { slid: 38 })])).toEqual([true, false]);
});
