// Dragon Gate Square: its plan can be dressed, its spots stand on free floor, and it stays within what a district may cost.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/dragon-gate/card';
import { load } from '../../src/districts/dragon-gate/look';
import { DECK, HOUSES, KIOSKS, PLAN, TEMPLE, isHole } from '../../src/districts/dragon-gate/plan';
import { TERRACE } from '../../src/districts/dragon-gate/south';
import { faults, onWay } from '../../src/look/street/plan';

test('the kit finds no fault in the plan', () => { expect(faults(PLAN)).toEqual([]); });
test('every spot is on the deck, in no house, no hole and not in the temple', () => {
  for (const [name, { at: { x, z } }] of Object.entries(card.spots).filter(([n]) => !n.endsWith('-keeper'))) {
    expect(x > DECK[0] && x < DECK[1] && z > DECK[2] && z < TERRACE[3] && !isHole(x, z), name).toBe(true);
    expect(Object.entries(HOUSES).filter(([, [x0, x1, z0, z1]]) => x > x0 - .4 && x < x1 + .4 && z > z0 - .4 && z < z1 + .4).map(([id]) => `${name} in ${id}`)).toEqual([]);
    expect(KIOSKS.filter(([kx, kz, turn]) => { const a = turn * Math.PI / 180, dx = x - kx, dz = z - kz; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < 1.8 && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < 1.3; }), `${name} in a kiosk`).toEqual([]);
    expect(Math.abs(x - TEMPLE.x) > TEMPLE.hall[0] || Math.abs(z - TEMPLE.z) > TEMPLE.hall[1], name).toBe(true);
  }
});
test('the plain houses and all that the city paints before them are left out', () => { const { min, max } = card.covers![0]!; for (const [id, [x0, x1, z0, z1, top]] of Object.entries(HOUSES).filter(([n]) => !n.startsWith('south'))) expect(x0 > min.x && x1 < max.x && z0 > min.z && z1 < max.z && top < max.y, id).toBe(true); expect(min.y < 250 && min.y > 249.5, 'what stands on the floor, and not the floor').toBe(true); });
test('the free way crosses no hole', () => { for (let x = DECK[0]; x < DECK[1]; x += .5) for (let z = DECK[2]; z < DECK[3]; z += .5) { const q = onWay(PLAN.way, x, z); if (q.off < q.free / 2) expect(isHole(x, z), `${x} ${z}`).toBe(false); } });
test('it costs no more than 850,000 triangles', async () => {
  const { look, lamps } = await load(), l = look!, all = [...Object.values(l.shapes), l.green, l.cloth, l.awnings, l.goods, l.wet].reduce((n, s) => n + (s?.triangles ?? 0), 0); console.log(all, 'triangles,', lamps!.length, 'lamps'); expect(all).toBeLessThan(850_000);
}, 40_000);
test('nothing of it is higher than its box or far beside it', async () => {
  const { look } = await load(), g = look!.shapes['dragon-gate']!.build(); g.computeBoundingBox(); const { min, max } = g.boundingBox!; expect([min.y > 225.9 && card.box.min.y < 237, max.y < card.box.max.y + 6, min.x > -36, max.x < 38, min.z > 72, max.z < 166]).toEqual([true, true, true, true, true, true]);
}, 40_000);
