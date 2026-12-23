// Szeto's gantry in Sparrow Town: her part finds fire and beams from her mark alone, he can walk from the way in to the forge round every gap, and falls into the net.
import { describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { DECK, GAPS, PLACE, SZETO, gantryOfSzeto, solidsOfSzeto } from '../../src/districts/sparrow-town/szeto';
import { spot } from '../../src/districts/sparrow-town/where';
import { GridNav } from '../../src/foes/nav';
import { Shape } from '../../src/look/parts/shape';
import { placeOf } from '../../src/zone/open/szeto';
import { Place } from '../../src/core/place';
import { Bot } from '../bot';

const { x, y, z } = SZETO.mark.at, AROUND = { min: { x: x - 26, y: y - 1.5, z: z - 26 }, max: { x: x + 26, y: y + 2.4, z: z + 26 } };
describe("Szeto's gantry", () => {
  it('lies as her mark says', () => {
    const p = placeOf(SZETO.mark); for (const k of ['x', 'y', 'z'] as const) { expect(p.forge[k]).toBeCloseTo(PLACE.forge[k], 1); p.beams.forEach((b, i) => { const own = PLACE.beams[PLACE.beams.length - 1 - i]!; expect(b[k], `beam ${i} ${k}`).toBeCloseTo(own[k], 1); }); }
    const way = SZETO.in; expect(Math.sin(way.facing) * (x - way.at.x) + Math.cos(way.facing) * (z - way.at.z)).toBeGreaterThan(20);
  });
  it('can be walked round every gap, and under each a net holds him', async () => {
    const p = await Physics.create(); p.addStatic(solidsOfSzeto()); p.refreshQueries(); const nav = new GridNav(p, AROUND), a = nav.nearest(SZETO.in.at, 0.8), b = nav.nearest(SZETO.mark.at, 0.8); expect(a && b && nav.path(a, b)).toBeTruthy();
    for (const g of GAPS) { const [X, Y, Z] = spot((g.x[0] + g.x[1]) / 2, (g.z[0] + g.z[1]) / 2, DECK.y + 1), hit = p.cast(X, Y, Z, 0, -1, 0, 8); expect(hit?.t).toBeGreaterThan(3.5); expect(hit?.t).toBeLessThan(5); }
    for (const { x: X, y: Y, z: Z } of PLACE.beams) expect(p.cast(X, Y + 0.2, Z, 0, -1, 0, 8)?.t, 'the deck lies under every beam she stands on').toBeLessThan(4.5); p.world.free();
  });
  it('lets nobody over a rail, nor out of the net: to every side, with leaps', async () => {
    const p = await Physics.create(); p.addStatic(solidsOfSzeto()); p.refreshQueries(); const { from, to, near, far } = DECK, o = spot(from, near), u = spot(to, near), w = spot(from, far), long = to - from, wide = far - near;
    /** where that is on the deck: m along it and across it, from its corner */
    const on = (v: { x: number; z: number }): [number, number] => { const a = v.x - o[0], b = v.z - o[2]; return [(a * (u[0] - o[0]) + b * (u[2] - o[2])) / long, (a * (w[0] - o[0]) + b * (w[2] - o[2])) / wide]; };
    for (const h of [DECK.y, DECK.net]) for (const [s, q, ds, dq] of [[15.9, 9.3, 0, 1], [15.9, 9.3, 0, -1], [9.5, 9.3, -1, 0], [31, 9.3, 1, 0]] as const) {
      const [X, Y, Z] = spot(s, q, h + 0.1), [TX, , TZ] = spot(s + ds, q + dq), b = new Bot(new Place(p), { x: X, y: Y, z: Z }); b.run(0.3); b.stick(TX - X, TZ - Z); for (let i = 0; i < 6; i++) { b.pad.tap('jump'); b.run(0.5); }
      const [a, c] = on(b.hero.pos), name = `from ${s}, ${q} at ${h} towards ${ds}, ${dq}: ${a.toFixed(1)}, ${c.toFixed(1)}`; expect(a > -0.3 && a < long + 0.3 && c > -0.3 && c < wide + 0.3, name).toBe(true); expect(b.hero.pos.y, name).toBeGreaterThan(spot(0, 0, DECK.net)[1] - 1);
    }
    p.world.free();
  });
  it('is drawn in few enough triangles', () => { const s = new Shape(); gantryOfSzeto(s); if (process.env.SAY) console.log('GANTRY', s.triangles); expect(s.triangles).toBeGreaterThan(2000); expect(s.triangles).toBeLessThan(45_000); });
});
