import { expect, test } from 'vitest';
import { chart, COLOUR, colourOf } from '../../src/mmo/hud/chart';
import type { Mark } from '../../src/mmo/state';

const boss = (more: Partial<Mark> = {}): Mark => ({ id: 'b', kind: 'boss', at: { x: 5, y: 0, z: 0 }, name: 'Boss', level: 5, over: null, ...more });
/** what is written and how large the largest circle round a mark is */
const drawn = (pin: Mark, foes: object[] = []) => {
  const words: string[] = []; let round = 0; const g = new Proxy({} as Record<string, unknown>, { get: (o, k) => (k in o ? o[k as string] : k === 'fillText' ? (t: string) => { words.push(t); } : k === 'arc' ? (_x: number, _y: number, r: number) => { round = Math.max(round, r); } : k === 'measureText' ? () => ({ width: 40 }) : k === 'createRadialGradient' ? () => ({ addColorStop() { /* nothing */ } }) : () => undefined), set: (o, k, v) => { o[k as string] = v; return true; } });
  const spots = chart(g as unknown as CanvasRenderingContext2D, { w: 600, h: 400, dpr: 1 }, { reach: 40, yaw: 0, round: false, plan: { picture: { width: 10, height: 10 }, at: { x: 0, z: 0 }, half: 5, scale: 1 }, now: { hero: { pos: { x: 0, y: 0, z: 0 }, facing: 0 }, fight: { foes } }, mmo: { pins: [pin] }, to: null, beat: 0 } as never);
  return { words, round, spots: spots.length };
};

test('a boss has three looks: to be fought, still too strong, beaten', () => {
  expect(new Set([colourOf(boss()), colourOf(boss({ pale: true })), colourOf(boss({ done: true }))]).size).toBe(3);
  expect(colourOf(boss({ pale: true, done: true }))).toBe(colourOf(boss({ done: true }))); expect(colourOf({ ...boss(), kind: 'elite' })).toBe(COLOUR.elite);
});
test('the large map says who it is and the level, on a shield larger than an elite\'s', () => {
  const b = drawn(boss()), e = drawn({ ...boss(), kind: 'elite' }); expect(b.words).toContain('Boss, level 5'); expect(b.round).toBeGreaterThan(e.round);
});
