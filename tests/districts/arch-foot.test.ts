// The medicine yard (The Eleventh Guard): its two stairs can be walked, the guard's round is free, and the thieves come down where there is room.
import { describe, expect, it } from 'vitest';
import { card } from '../../src/districts/arch-foot/card';
import { shapes, solids } from '../../src/districts/arch-foot/shapes';
import { BACK, BLOCKS, DOWN, LANDING, RIM, ROUND, STORE, TOP, YARD, ZERO } from '../../src/districts/arch-foot/where';

const all = solids().filter((s) => !s.edge && !s.rot), inside = (x: number, z: number, more = 0) => all.filter((s) => Math.abs(x - s.x) < s.hx + more && Math.abs(z - s.z) < s.hz + more);
/** the highest floor at a place that is no railing: whatever is wider than a hand */
const floor = (x: number, z: number, plain: number): number => Math.max(plain, ...inside(x, z).filter((s) => Math.min(s.hx, s.hz) > .1).map((s) => s.y + s.hy));
describe('the medicine yard', () => {
  it('has two stairs without a step higher than a shin', () => {
    let last = LANDING; for (let x = BACK.landing.west + .5; x > BACK.landing.west - BACK.steps * BACK.run - .6; x -= .05) { const y = floor(x, (BACK.north + BACK.south) / 2, TOP); expect(Math.abs(y - last), `${x.toFixed(2)} on the back stair`).toBeLessThan(.19); last = y; } expect(last).toBe(TOP);
    last = TOP; for (let x = DOWN.landing.west + .3; x < DOWN.landing.east + DOWN.steps * DOWN.run + .4; x += .05) { const y = floor(x, (DOWN.north + DOWN.south) / 2, YARD); expect(Math.abs(y - last), `${x.toFixed(2)} on the way down`).toBeLessThan(.19); last = y; } expect(last).toBe(YARD);
  });
  it('leaves the round free, wide enough for a man and a hand on each side', () => {
    for (let i = 1; i < ROUND.length; i++) for (let k = 0; k <= 1; k += .05) {
      const a = ROUND[i - 1]!, b = ROUND[i]!, x = ZERO[0] + a[0] + (b[0] - a[0]) * k, z = ZERO[1] + a[1] + (b[1] - a[1]) * k; expect(inside(x, z, .55).filter((s) => s.y - s.hy < YARD + 2).length, `${i} at ${k.toFixed(2)}`).toBe(0); expect(x).toBeGreaterThan(RIM.west + 1); expect(x).toBeLessThan(STORE.west - 1);
    }
  });
  it('makes a stair of the crates at the wall, and nothing stands over another', () => {
    const [, low, high] = BLOCKS; expect(low![4]).toBeLessThan(1.2); expect(high![4] - low![4]).toBeLessThan(1.2); expect(TOP - YARD - high![4]).toBeLessThan(1.2);
    for (const [i, a] of BLOCKS.entries()) for (const b of BLOCKS.slice(i + 1)) expect(Math.abs(a[0] - b[0]) < a[2] + b[2] - .01 && Math.abs(a[1] - b[1]) < a[3] + b[3] - .01).toBe(false);
  });
  it('sets him on a floor at each of its spots', () => { for (const [name, { at }] of Object.entries(card.spots)) { const plain = at.y > LANDING - 1 ? LANDING : at.y > TOP - 1 ? TOP : YARD; expect(at.y - .05, name).toBe(plain); expect(inside(at.x, at.z, .3).filter((s) => s.y + s.hy > at.y && s.y - s.hy < at.y + 1.8).map((s) => [s.x, s.y, s.z]), name).toEqual([]); } });
  it('costs little', () => { const { look, lamps } = shapes({ phone: true }), n = Object.values(look.shapes).reduce((k, s) => k + s.triangles, look.wet?.triangles ?? 0); console.log('medicine yard:', n, 'triangles,', lamps?.length, 'lamps'); expect(n).toBeLessThan(60_000); });
});
