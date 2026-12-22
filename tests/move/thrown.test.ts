// P7: everybody falls by the hero's rule. A guard thrown off a deadly edge dies; one on a line hangs, and climbs back.
import { describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { hurtBy } from '../../src/move/falls';
import { SafetyLine } from '../../src/move/line';
import { box } from './hands';
import { ring, type Ring } from '../combat/ring';

/** ground is ground: these guards go nowhere on foot */
const nav = { nearest: (p: Vec) => ({ ...p }), path: () => null, lineClear: () => true };
/** rig() has a floor at y 50. A tower of this height over it, the hero far off on the floor */
const tower = (h: number) => ring({ nav, boxes: [box(0, 50 + h / 2, 0, 4, h / 2, 4)], at: { x: -22, y: 50, z: 0 } });
function guard(r: Ring, h: number, line = false) {
  const at = { x: 3.3, y: 50 + h + 0.05, z: 0 }, f = r.fight.spawn('cleaver_boy', 1, at);
  f.falls = 'his';
  if (line) f.line = new SafetyLine({ x: 2, y: 50 + h, z: 0 });
  r.run(0.3);
  expect(f.alive).toBe(true);
  return f;
}

describe('a guard thrown off an edge', () => {
  it('dies of 26 m and lives through 24 m, as the hero does', async () => {
    for (const [h, dies] of [[24, false], [26, true]] as const) {
      const r = await tower(h), f = guard(r, h), hp = f.hp;
      f.hurl(9, 0, 3);
      r.run(8, () => !f.alive || (f.grounded && f.pos.y < 52));
      expect(f.alive, `${h} m`).toBe(!dies);
      if (dies) expect(r.of('kill')[0].cause).toBe('fall');
      if (!dies) expect(f.hp).toBeCloseTo(hp - f.maxHp * hurtBy(24.4), -1);
    }
  });
  it('on a line he hangs, and stands on the edge again', async () => {
    const r = await tower(60), f = guard(r, 60, true), hp = f.hp;
    f.hurl(9, 0, 3);
    expect(r.run(4, () => !!f.line?.held)).toBe(true);
    expect(f.pos.y).toBeLessThan(109); expect(f.pos.y).toBeGreaterThan(104);
    r.run(1); expect(f.alive).toBe(true);
    expect(r.run(9, () => f.grounded && !f.line!.held)).toBe(true);
    expect(f.pos.y).toBeGreaterThan(109.9); expect(f.hp).toBe(hp);
  });
  it('the broken one: without the line the same throw kills', async () => {
    const r = await tower(60), f = guard(r, 60);
    f.hurl(9, 0, 3);
    expect(r.run(8, () => !f.alive)).toBe(true);
  });
});
