// The freight yard (The Tenth Family): its stair can be walked, the tracks are free from shed to shed, and the train does what the brake says.
import { describe, expect, it } from 'vitest';
import { card } from '../../src/districts/edge-gate-yard/card';
import { shapes } from '../../src/districts/edge-gate-yard/shapes';
import { STEPS, solids } from '../../src/districts/edge-gate-yard/solids';
import { WHEN, car, gateOpen, rolling } from '../../src/districts/edge-gate-yard/train';
import { BOX, CARS, GAP, RIM, ROLLS, STAIR, YARD } from '../../src/districts/edge-gate-yard/where';

const all = solids().filter((s) => !s.edge && !s.rot), inside = (x: number, z: number, more = 0, of = all) => of.filter((s) => Math.abs(x - s.x) < s.hx + more && Math.abs(z - s.z) < s.hz + more);
const inTheWay = (x: number, z: number, y: number, more: number, of = all) => inside(x, z, more, of).filter((s) => s.y + s.hy > y + .3 && s.y - s.hy < y + 1.8).map((s) => [s.x, s.y, s.z]);
describe('the freight yard', () => {
  it('has a stair to the signal box without a step higher than a shin, and room on it', () => {
    const x = (STAIR.west + STAIR.east) / 2; let last: number = YARD;
    for (let z = STAIR.foot - .5; z < STAIR.head + .6; z += .05) { const y = Math.max(YARD, ...inside(x, z).filter((s) => s.tone === 'floor' && s.y + s.hy <= BOX.floor + .01).map((s) => s.y + s.hy)); expect(y - last, `${z.toFixed(2)}`).toBeLessThan(.2); expect(y).toBeGreaterThanOrEqual(last - .001); expect(inTheWay(x, z, y, .3), `${z.toFixed(2)}`).toEqual([]); last = y; }
    expect(last).toBeCloseTo(BOX.floor, 5); expect(STEPS.run).toBeGreaterThan(.28);
  });
  it('leaves the way of the rolling cars free', () => {
    for (let t = 0; t < 40; t += .5) for (const { x, z } of rolling(t)) if (z > RIM.north + ROLLS.long && z < RIM.south - ROLLS.long) for (const dx of [-ROLLS.half, 0, ROLLS.half]) for (const dz of [-ROLLS.long, 0, ROLLS.long]) expect(inTheWay(x + dx, z + dz, YARD, .02), `${t} s, ${x} ${z}`).toEqual([]);
  });
  it('opens its east fence only for whoever may come on foot', () => {
    expect(inTheWay(RIM.east, GAP.z, YARD, .3).length).toBeGreaterThan(0);
    const open = solids(true).filter((s) => !s.edge && !s.rot); expect(inTheWay(RIM.east, GAP.z, YARD, .4, open)).toEqual([]);
  });
  it('sets him on a free floor at each of its spots', () => { for (const [name, { at }] of Object.entries(card.spots)) { expect([YARD, BOX.floor], name).toContain(+(at.y - .05).toFixed(3)); expect(inTheWay(at.x, at.z, at.y - .05, .3), name).toEqual([]); } });
  it('lets the train go or stand, and opens the hatches only when it is stopped', () => {
    const n = Array.from({ length: CARS.n }, (_, i) => i + 1);
    expect(n.every((i) => car(i, { how: 'there', t: 0 }).on)).toBe(true); expect(n.some((i) => car(i, { how: 'gone', t: 0 }).on && i !== 7)).toBe(false);
    expect(n.every((i) => car(i, { how: 'stopped', t: 0 }).open > .9)).toBe(true); expect(n.every((i) => car(i, { how: 'there', t: 0 }).open === 0)).toBe(true);
    // (the gate stands open for the train, and shuts behind it, or when it is stopped)
    expect(gateOpen({ how: 'there', t: 0 })).toBe(1); expect(gateOpen({ how: 'goes', t: WHEN.out })).toBeLessThan(.05); expect(gateOpen({ how: 'bangs', t: 9 })).toBe(0);
  });
  it('costs little', () => { const { look, lamps } = shapes({ phone: true }), n = Object.values(look.shapes).reduce((k, s) => k + s.triangles, look.wet?.triangles ?? 0); console.log('freight yard:', n, 'triangles,', lamps?.length, 'lamps'); expect(n).toBeLessThan(90_000); });
});
