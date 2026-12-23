// The east of Goodnight Bridge, shut: no edge without a house or a railing, the street free from end to end, and what the card takes out really out.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/goodnight-bridge-east/card';
import { people } from '../../src/districts/goodnight-bridge-east/people';
import { PLAN } from '../../src/districts/goodnight-bridge-east/plan';
import { edges, solidsOf } from '../../src/districts/goodnight-bridge-east/shapes';
import { EASTERN, FROM, OVER, RAILS, TO } from '../../src/districts/goodnight-bridge-east/where';
import { DECK, MID } from '../../src/districts/goodnight-bridge/where';
import { faults } from '../../src/look/street/plan';

const houses = [...EASTERN, ...([1, -1] as const).map((side) => ({ x0: OVER.x - OVER.half, x1: OVER.x + OVER.half, side, from: OVER.from, to: OVER.to }))];
const ours = solidsOf().map((b) => ({ x: b.x, z: b.z, hx: b.hx, hz: b.hz })), city = houses.map((h) => ({ x: (h.x0 + h.x1) / 2, z: MID + h.side * (h.from + h.to) / 2, hx: (h.x1 - h.x0) / 2, hz: (h.to - h.from) / 2 }));
const clear = (x: number, z: number): number => Math.min(...[...ours, ...city].map((b) => Math.hypot(Math.max(0, Math.abs(x - b.x) - b.hx), Math.max(0, Math.abs(z - b.z) - b.hz))));
test('the plan has no faults', () => { expect(faults(PLAN)).toEqual([]); });
test('at every edge there is a house or a railing, and over each railing the unseen edge', () => {
  const over = edges(); for (const side of [-1, 1] as const) for (let x = FROM; x < TO; x += .1) {
    const house = houses.some((h) => h.side === side && x > h.x0 - .06 && x < h.x1 + .06), rail = RAILS.some((r) => r.side === side && x > r.x0 - .06 && x < r.x1 + .06); expect(house || rail, `${x.toFixed(1)} ${side}`).toBe(true);
    if (!house) expect(over.some((e) => e.edge === side && Math.abs(x - e.x) < e.hx + .1), `over ${x.toFixed(1)} ${side}`).toBe(true); }
});
test('the street is free from end to end, and nobody stands in anything', () => {
  for (let x = FROM + .5; x < TO - .5; x += .25) for (const q of [-1.5, 0, 1.5]) expect(clear(x, MID + q), `${x} ${q}`).toBeGreaterThan(1);
  for (const { id, at } of people.stands) if (at.y < DECK + .2) expect(clear(at.x, at.z), id).toBeGreaterThan(.2); for (const { id, along } of people.rounds) for (const { x, z } of along) expect(clear(x, z), id).toBeGreaterThan(.6);
});
test('the two beams are really out, and nothing else', () => {
  // (as src/zone/city/undress.ts measures them. Pieces 30676 and 30683 of 878defec: their middle and their size)
  for (const [x, y, z, wide, high, deep] of [[46.26, 344.67, -60.86, 8.88, .8, 2.2], [75.21, 347.67, -60.85, 8.72, .8, 2.2]] as const) { const r = Math.hypot(wide, deep) / 2;
    expect(card.gone!.some(({ min, max }) => x - r > min.x && x + r < max.x && z - r > min.z && z + r < max.z && y - high / 2 > min.y && y + high / 2 < max.y), `${x}`).toBe(true); }
  expect(card.open).toBeUndefined(); expect(DECK).toBe(337.75);
});
