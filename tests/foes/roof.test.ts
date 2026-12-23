import { expect, it } from 'vitest';
import type { DenFoe } from '../../src/foes/dens';
import { OWN } from '../../src/foes/kinds';
import { ring } from '../combat/ring';

it('goes back and gets well when nobody can follow him up to where he stands, also where the grid leads to the street under him', async () => {
  for (const street of [false, true]) {
    // he is on a shed, 2.65 m up
    const r = await ring({ level: 12, at: { x: 0, y: 52.7, z: 0 }, boxes: [{ x: 0, y: 51.325, z: 0, hx: 1.6, hy: 1.325, hz: 1.6 }] }), { fight } = r, { nav } = fight, path = nav.path.bind(nav), below = { x: 0, y: 50, z: -2.2 };
    if (street) nav.path = (a, b, most) => (b.y > 51.5 ? (path(a, below, most) ?? [below]) : path(a, b, most));
    fight.dens.add({ id: 'd', name: 'x', level: 12, box: { min: { x: -25, y: 48, z: -28 }, max: { x: 25, y: 56, z: 25 } }, foes: ['shield', 'baton', 'baton'].map((id, i): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id]!, at: { x: i * 2 - 2, y: 50.05, z: -12 } })) } as never);
    fight.dens.tick(); const men = [...fight.foes]; for (const f of men) { f.wake(); f.hp = Math.round(f.maxHp * 0.6); }
    expect(r.hero.pos.y).toBeGreaterThan(52.5); r.run(4); expect(men.every((f) => f.awake), 'they try first').toBe(true);
    let well = false; r.run(20, () => (well = men.every((f) => f.hp === f.maxHp && !f.awake))); expect(well, street ? 'a way that ends below' : 'no way').toBe(true);
  }
});
