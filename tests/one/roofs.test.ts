// The free street's roofs: whatever is to be found lies on a floor with room to stand, every iron lands him on its roof, and he gets up there with his
// own jumps, hook and hands.
import { beforeAll, expect, test } from 'vitest';
import type { PlaceParts } from '../../pages/one/types';
import { GridNav } from '../../src/foes/nav';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rng } from '../../src/core/rng';
import { ClimbBot, type Leg } from '../../src/move/climb-bot';
import { free, GROUND } from '../../src/one/m3/ground';
import { roofs, TOPS } from '../../src/one/m3/roofs';
import { Hands } from '../move/hands';

let parts: PlaceParts, place: Place;
beforeAll(async () => { parts = await roofs({} as never); const { ground } = parts; place = new Place(await Physics.create(), { solids: ground.solids, anchors: ground.anchors ?? [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 2 } }); });

test('what is to be found has its mark, and nobody falls from it', () => {
  const { views, hidden } = free.ground.finds!, names = [...views.map((v) => `view ${v.id}`), ...hidden.map((h) => `find ${h.id}`)];
  expect(new Set(names).size).toBe(names.length); expect(Object.keys(parts.marks).filter((n) => /^(find|view) /.test(n)).sort()).toEqual([...names].sort());
  for (const n of names) { const { at, facing } = parts.marks[n]!, h = new Hands(place, at, parts.ground.catches, facing); h.run(0.6); const p = h.hero.pos; expect([n, h.hero.grounded, Math.hypot(p.x - at.x, p.z - at.z) < 0.05, Math.abs(p.y - at.y) < 0.1]).toEqual([n, true, true, true]); h.remove(); }
});
test('nothing drawn has a broken number in it', () => { for (const [name, shape] of Object.entries(parts.look!.shapes)) expect([name, [...(shape as unknown as { p: number[] }).p].some(Number.isNaN)]).toEqual([name, false]); });
test('every iron lands him on a floor', () => { for (const a of parts.ground.anchors!) { const c = place.phys.cast(a.land!.x, a.land!.y + 1, a.land!.z, 0, -1, 0, 2); expect([a.id, !!c && Math.abs(1 - c.t) < 0.05]).toEqual([a.id, true]); } });

const v = (x: number, z: number) => ({ x, z }), leg = (how: Leg['how'], x: number, z: number, dx: number, dz: number, jump: number, y: number): Leg => ({ how, from: v(x, z), dir: v(dx, dz), jump, y });
test.each([
  ['the hook from the street\'s foot', [1.5, -7.8, 34.6], leg('hook', 1.2, 34.6, 1, 0, 0, TOPS.e5 - 0.1)], ['the hook on the other side', [-1.5, -7.8, 38.4], leg('hook', -1.2, 38.4, -1, 0, 0, TOPS.w6 - 0.1)], ['the hook from the landing', [-1.5, -5, 16.4], leg('hook', -1.2, 16.4, -1, 0, 0, TOPS.w3 - 0.1)],
  ['the hook from the theatre\'s step', [1.5, 0.1, 3], leg('hook', 0.5, 2.9, 0.9, 0.4, 0, TOPS.e1 - 0.1)], ['the pipes of the tower', [2.4, 9, -3], leg('holds', 2.4, -3.9, 0, -1, 0, 13.5)], ['the hook from the arm', [9, 13.7, -7], leg('hook', 9, -7, -1, 0, 0, 18.3)], ['on to the tank', [4, 18.5, -7], leg('up', 4.1, -7, -1, 0, 0.15, 21.3)],
] as const)('up by %s', (_n, [x, y, z], way) => {
  const h = new Hands(place, { x, y, z }, parts.ground.catches), bot = new ClimbBot(h.hero, [way]); let t = 0; for (; t < 15 && !bot.done; t += 1 / 60) { bot.think(h.look); h.hero.tick(bot.pad, h.look); place.phys.step(); } expect(bot.done).toBe(true); h.remove();
});

/** he runs there, jumps once and once more, at some moment or other: one of a few tries has to do it */
test.each([
  ['the end house, by its pipes', [-0.55, -7.8, 44.5], [-6, 6, 47, 53], 2.13], ['the raft', [-5.4, 4.02, 26], [-1.1, 1.1, 24.9, 27.1], -0.6], ['the ledge behind the third house', [-11, 5.71, 10.6], [-12.6, -11.4, 9.2, 12.4], 2.3], ['the canopy', [-1, 0.02, 3], [-3.1, 3.1, 0, 2.5], 3.9], ['the theatre\'s roof', [0, 3.92, 1.2], [-4.7, 4.7, -10, 0], TOPS.theatre],
  ['the shed', [7, 3.32, 14.6], [5.6, 8.4, 13.4, 20.4], 5.5],
] as const)('to %s', (name, [x, y, z], [x0, x1, z0, z1], top) => {
  const rng = new Rng(name), r = () => rng.next(); let got = false;
  for (let n = 0; n < 60 && !got; n++) {
    const h = new Hands(place, { x, y, z }, parts.ground.catches), to = v(x0 + (x1 - x0) * r(), z0 + (z1 - z0) * r()), first = 0.1 + r() * 0.9, second = first + 0.25 + r() * 0.5; if (r() < 0.5) h.pad.press('sprint'); r(); let i = 0;
    got = h.run(4.5, () => {
      const p = h.hero.pos, dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz) || 1, t = h.pad.now; if (d > 0.3) h.stick(dx / d, dz / d); else h.stick(0, 0); if (h.hero.st === 'climb') { h.pad.move.x = 0; h.pad.move.y = 1; }
      if (i === 0 && t > first) { i = 1; h.pad.press('jump'); } if (i === 1 && t > second) { i = 2; h.pad.release('jump'); h.pad.press('jump'); } if (i === 2 && t > second + 0.2) { i = 3; h.pad.release('jump'); }
      return h.hero.grounded && Math.abs(p.y - top) < 0.12 && p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;
    }); h.remove();
  }
  expect(got).toBe(true);
});
test('from the tower the umbrella carries him to the mast', () => {
  const h = new Hands(place, { x: 3.2, y: 18.5, z: -5.4 }, parts.ground.catches); h.hero.umbrella = true; let off = false;
  h.run(12, () => { const p = h.hero.pos, x = 9.7 - p.x, z = 15 - p.z, d = Math.hypot(x, z); h.stick(d > 0.3 ? x / d : 0, d > 0.3 ? z / d : 0); if (!off && p.z > -5) { off = true; h.pad.press('jump'); } if (off && d < 0.9) h.pad.release('jump'); return off && d < 2 && h.hero.grounded; });
  expect(h.hero.pos.y).toBeCloseTo(12.6, 1); h.remove();
});

test('has room on its roof for the camp up there, and they can walk to each other and to where the hook sets him down', () => {
  const c = GROUND.camps.find((x) => x.roof)!, nav = new GridNav(place.phys, c.roof!), lands = parts.ground.anchors!.find((a) => a.id === 'roof-w6')!.land!;
  for (const f of c.bands.flat()) { const near = Math.min(...nav.pos.map((p) => Math.hypot(p.x - f.at.x, p.y - f.at.y, p.z - f.at.z))); expect(near, `${f.at.x} ${f.at.z}`).toBeLessThan(0.6); expect(nav.path(f.at, lands)?.length ?? 0, `${f.at.x} ${f.at.z}`).toBeGreaterThan(0); }
});
