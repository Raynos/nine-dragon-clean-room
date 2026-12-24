// The ropemakers' street on Goodnight Bridge: no edge without a house or a railing, the way free to the stair and down it, and nobody stands in anything.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/goodnight-bridge-west/card';
import { people } from '../../src/districts/goodnight-bridge-west/people';
import { PLAN, solidsOf } from '../../src/districts/goodnight-bridge-west/plan';
import { DRY, FROM, HOMES, LEDGE, onSpan, RAILS, ROW, RUN, SPAN, STAIR, step, TERRACE, TO, YARD } from '../../src/districts/goodnight-bridge-west/where';
import { zone } from '../../src/districts/goodnight-bridge-west/zone';
import { DECK, MID } from '../../src/districts/goodnight-bridge/where';
import { faults } from '../../src/look/street/plan';

const city = HOMES.map((h) => ({ x: (h.x0 + h.x1) / 2, y: DECK + 3, z: MID + h.side * (h.from + h.to) / 2, hx: (h.x1 - h.x0) / 2, hy: 3, hz: (h.to - h.from) / 2, yaw: 0 }));
const ours = solidsOf().filter((b) => b.tone !== 'floor').map((b) => ({ ...b, yaw: b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0 }));
/** how far the nearest wall is from a place, for somebody who stands at this height */
const clear = (x: number, y: number, z: number): number => Math.min(...[...ours, ...city].filter((b) => b.y + b.hy > y + .35 && b.y - b.hy < y + 1.7).map((b) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz)); }));
test('the plan has no faults', () => { expect(faults(PLAN)).toEqual([]); });
test('at every edge of the deck there is a house or a railing, and none unseen', () => {
  for (const side of [-1, 1] as const) for (let x = FROM; x < TO; x += .1) expect(HOMES.some((h) => h.side === side && x > h.x0 - .06 && x < h.x1 + .06) || RAILS.some((r) => r.side === side && x > r.x0 - .06 && x < r.x1 + .16), `${x.toFixed(1)} ${side}`).toBe(true);
  expect(solidsOf().filter((b) => b.edge)).toEqual([]); expect(HOMES.every((h) => h.x1 <= YARD.x0 || h.x0 >= YARD.x1 || h.side < 0)).toBe(true);
  for (let z = -60.4; z < -51; z += .2) expect(clear(FROM + .4, DECK, z), `the end, ${z}`).toBeLessThan(.4);
});
test('the way is free along the street, down both flights and out on to the ledge, and no rope hangs in his face', () => {
  for (let x = TO - .5; x > FROM + 1; x -= .25) for (const q of [-1.5, 0, 1.5]) expect(clear(x, DECK, MID + q), `${x} ${q}`).toBeGreaterThan(1);
  for (const low of [false, true]) { const z = low ? -62.9 : -68.7; for (let i = 0; i < STAIR.n; i++) { const { y, x0, x1 } = step(low, i); expect(clear((x0 + x1) / 2, y, z), `${low} ${i}`).toBeGreaterThan(1); } }
  for (const [x, y, z] of [[FROM + 1, DECK, -68.7], [-178.1, DECK, -68.7], [-190.2, STAIR.half, -68.7], [-190.2, STAIR.half, -65.8], [-190.2, STAIR.half, -62.9], [-178.4, LEDGE, -62.9]] as const) expect(clear(x, y, z), `${x} ${z}`).toBeGreaterThan(.7);
  expect(Math.min(RUN.high - .5, DRY.high - 1.6)).toBeGreaterThan(2.3);
});
test('each step is a stair\'s, and the last ends at its landing', () => { for (const [low, top, foot] of [[false, DECK, STAIR.half], [true, STAIR.half, LEDGE]] as const) { const ys = [top, ...Array.from({ length: STAIR.n }, (_, i) => step(low, i).y), foot]; for (let i = 1; i < ys.length; i++) { expect(ys[i - 1]! - ys[i]!).toBeGreaterThan(.15); expect(ys[i - 1]! - ys[i]!).toBeLessThan(.2); } } expect(step(false, STAIR.n - 1).x0).toBeCloseTo(STAIR.turn, 5); expect(step(true, STAIR.n - 1).x1).toBeCloseTo(STAIR.head, 5); });
test('nobody stands in a wall, and the gang not either', () => {
  for (const { id, at } of people.stands) expect(clear(at.x, at.y, at.z), id).toBeGreaterThan(id.startsWith('looks-') ? .18 : .25); for (const { id, along } of people.rounds) for (const { x, y, z } of along) expect(clear(x, y, z), id).toBeGreaterThan(.45);
  for (const c of zone.camps) for (const f of c.bands.flat()) expect(clear(f.at.x, f.at.y, f.at.z)).toBeGreaterThan(.6);
  for (const [n, { at }] of Object.entries(card.spots)) expect(clear(at.x, at.y, at.z), n).toBeGreaterThan(n.startsWith('smith') ? .3 : .6);
});
test('the hanging bridge is open at both ends, no step on it is higher than a stair\'s, and its ropes stand on both sides', () => {
  for (const [x, y, z] of [[-177.9, ROW, TERRACE.z0 + .4], [-178.6, ROW, TERRACE.z1 - .8], [-178.1, DECK, MID - 9.4]] as const) expect(clear(x, y, z), `${x} ${z}`).toBeGreaterThan(.45);
  for (let i = 0; i <= 40; i++) { const [x, y, z] = onSpan(i / 40), next = onSpan(Math.min(1, i / 40 + .5 / 14.4)); expect(clear(x, y, z), `${i}`).toBeGreaterThan(.75); expect(Math.abs(next[1] - y)).toBeLessThan(.12); for (const e of [-1, 1]) expect(clear(x + e * (SPAN.half - .1), y, z), `${i} ${e}`).toBeLessThan(.2); }
});
