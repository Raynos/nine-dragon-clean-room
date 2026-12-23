// The sunken court beside the New Tower's bridge (D21): one comes down nine steps and up again, sees the screen from every bench, and falls off nowhere.
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/sunken-court/card';
import { BENCHES, FOOT_Z, LOW, MID, SCREEN, STAIR, X, Z, heightAt, solids } from '../../src/districts/sunken-court/plan';
import { shapes } from '../../src/districts/sunken-court/shapes';
import { zone } from '../../src/districts/sunken-court/zone';
import { solids as foot } from '../../src/districts/new-tower/foot';
import { COURT_GAP, Y } from '../../src/districts/new-tower/plan';

const opens = (open: boolean): void => { Object.assign(card, { open }); };
const over = (q: Solid, x: number, z: number, r = 0): boolean => { const t = 2 * Math.atan2(q.rot?.y ?? 0, q.rot?.w ?? 1), dx = x - q.x, dz = z - q.z; return Math.hypot(Math.max(0, Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) - q.hx), Math.max(0, Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) - q.hz)) <= r; };
const top = (x: number, z: number): number => Math.max(-Infinity, ...solids().filter((q) => q.tone === 'floor' && over(q, x, z)).map((q) => q.y + q.hy));
/** what stands in the way of a body .33 m thick with its feet at `y` */
const stops = (all: readonly Solid[], x: number, y: number, z: number): Solid[] => all.filter((q) => q.tone !== 'floor' && q.y + q.hy > y + .3 && q.y - q.hy < y + 1.6 && over(q, x, z, .33));

test('nine steps lead down through the gap in the railing, none higher than he walks up', () => {
  opens(true); const all = [...solids(), ...foot(true, true)]; let was = Y;
  for (let z = Z[0] - .9; z < FOOT_Z + 2; z += .08) { const y = z < Z[0] ? Y : top(MID, z); expect(Math.abs(y - was), `z ${z.toFixed(2)}`).toBeLessThan(.2); if (z > Z[0]) expect(y).toBeCloseTo(heightAt(MID, z), 2); expect(stops(all, MID, y, z), `z ${z.toFixed(2)}`).toEqual([]); was = y; }
  expect(was).toBeCloseTo(LOW, 3); expect(STAIR.steps).toBe(9);
});
test('while the court is shut the railing runs on over the gap, and beside it it always does', () => {
  const rail = (x: number): boolean => foot(true, true).some((q) => q.tone === 'wall' && over(q, x, Z[0] - .2, .3) && q.y + q.hy > Y + .5);
  opens(false); expect(rail(MID)).toBe(true); opens(true); expect(rail(MID)).toBe(false); for (const x of [COURT_GAP[0] - .6, COURT_GAP[1] + .6]) expect(rail(x), `${x}`).toBe(true);
});
test('round the drop there is a wall and an unseen edge over it, which holds towards the outside', () => {
  const all = solids(), edges = all.filter((q) => q.edge); expect(edges.length).toBe(3);
  for (const e of edges) { const t = 2 * Math.atan2(e.rot!.y, e.rot!.w), out = [Math.sin(t), Math.cos(t)] as const; expect(top(e.x + out[0] * .6, e.z + out[1] * .6)).toBe(-Infinity); expect(top(e.x - out[0] * .6, e.z - out[1] * .6)).toBeCloseTo(LOW, 3); expect(all.some((q) => q.tone === 'wall' && !q.edge && over(q, e.x, e.z) && q.y + q.hy > Y + .3)).toBe(true); }
});
test('between the benches he gets through, and to what lies there', () => {
  const all = solids(), free = (x: number, z: number, who: string): void => expect(stops(all, x, LOW, z), who).toEqual([]);
  for (let z = FOOT_Z + .5; z < 157.9; z += .2) free(MID, z, `aisle ${z.toFixed(1)}`); for (const [a, b, z] of BENCHES) for (let x = a; x < b; x += .4) free(x, z - .8, `row ${z}, ${x.toFixed(1)}`);
  for (const [name, { at }] of Object.entries(card.spots)) expect(stops([...all, ...foot(true, true)], at.x, at.y, at.z), name).toEqual([]);
  for (const h of zone.finds!.hidden) { const { x, z } = h.on!.at; expect(x > X[0] && x < X[1] && z > Z[0] && z < Z[1], h.id).toBe(true); expect([.7, 1].some((r) => [0, 1, 2, 3, 4, 5].some((k) => !stops(all, x + Math.sin(k) * r, LOW, z + Math.cos(k) * r).length)), h.id).toBe(true); }
});
test('its shapes come out of a worker, with few lamps', () => {
  const s = shapes({ phone: false }), flat = JSON.stringify({ lamps: s.lamps, solids: s.ground.solids }); expect(flat).not.toContain('null'); expect(s.lamps.length).toBeLessThanOrEqual(3); expect(SCREEN.from).toBeGreaterThan(Y);
  const n = Object.values(s.look.shapes).reduce((a, q) => a + q.triangles, 0); expect(n).toBeGreaterThan(1500); expect(n).toBeLessThan(40000);
});
