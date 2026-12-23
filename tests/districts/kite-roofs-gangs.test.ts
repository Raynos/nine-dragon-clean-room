// The gangs of the Kite Roofs: the kite cutters behind the houses with their master, and the two men of the company who walk the ridge.
import { expect, it } from 'vitest';
import type { BoxCol } from '../../src/core/physics';
import { card } from '../../src/districts/kite-roofs/card';
import { finds } from '../../src/districts/kite-roofs/finds';
import { people } from '../../src/districts/kite-roofs/people';
import { POSTS, ridge, ridgeRims, ridgeSolids, WALK } from '../../src/districts/kite-roofs/ridge';
import { bodies } from '../../src/districts/kite-roofs/things';
import { HOUSES } from '../../src/districts/kite-roofs/where';
import { BEAT, zone } from '../../src/districts/kite-roofs/zone';
import { GridNav } from '../../src/foes/nav';
import { eliteOf } from '../../src/zone/grounds';
import { pointsOf } from '../../src/zone/works';
import { yard, type Yard } from '../foes/yard';

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z), [toll, glass, watch] = ['toll', 'glass', 'watch'].map((n) => zone.camps.find((c) => c.id === `kite-roofs.${n}`)!) as [(typeof zone.camps)[number], (typeof zone.camps)[number], (typeof zone.camps)[number]];
it('two gangs and a patrol, each man in his own camp with room round him, and one master among the kite cutters', () => {
  expect([toll, glass, watch].every(Boolean)).toBe(true); expect(zone.camps.length).toBe(3); expect(watch.walks).toBeTruthy(); expect(watch.roof).toBeTruthy();
  for (const c of zone.camps) for (const b of c.bands) {
    expect(b.filter(eliteOf).length, c.name).toBe(c === glass ? 1 : 0); expect(b.length).toBe(c.bands[0]!.length);
    for (const { at, own } of b) {
      expect(own, 'a kind that exists').toBeTruthy(); const { min, max } = c.box; expect(at.x > min.x && at.x < max.x && at.y > min.y && at.y < max.y && at.z > min.z && at.z < max.z, `${c.name} ${at.x} ${at.z}`).toBe(true);
      for (const o of b) if (o.at !== at) expect(flat(o.at, at)).toBeGreaterThan(1.1);
      for (const h of HOUSES) expect(Math.abs(at.x - h.x) > h.hx + .6 || Math.abs(at.z - h.z) > h.hz + .6 || at.y > h.top - .5, `${c.name} beside ${h.id}`).toBe(true);
      for (const s of bodies()) expect(flat(at, s) > Math.hypot(s.hx, s.hz) + .4 || Math.abs(at.y + 1 - s.y) > s.hy + 1).toBe(true);
    }
  }
});
it('nobody lives, comes in or trades where they see him', () => {
  const at = [...people.stands.map((s) => s.at), ...people.rounds.flatMap((r) => r.along), ...['stop', 'rise', 'tea', 'tailor', 'end', 'court', 'lane'].map((n) => card.spots[n]!.at)];
  for (const c of [glass, watch]) for (const p of at) expect(Math.abs(p.y - c.mark.y) > 4 || flat(p, c.mark) > 9, `${c.name}: ${p.x} ${p.z}`).toBe(true);
});
it('there are six hidden things, four contracts, and two of those are no fight', () => {
  expect(finds.hidden.length).toBe(6); expect(new Set(finds.hidden.map((h) => h.id)).size).toBe(6); expect(zone.jobs.length).toBe(4); expect(zone.jobs.filter((j) => j.work).map((j) => j.work!.kind).sort()).toEqual(['bring', 'run']);
  const run = zone.jobs.find((j) => j.work?.kind === 'run')!, way = pointsOf(run.work!); expect(way.length).toBe(POSTS.length + 2); for (const p of way.slice(0, POSTS.length)) expect(Math.abs(p.x - ridge(p.z))).toBeLessThan(.4);
});

/** the ridge alone, with both men of the watch on it */
async function onTheRidge(): Promise<Yard> {
  const boxes = [...ridgeSolids(), ...ridgeRims(), { x: 180, y: 380, z: -200, hx: 60, hy: .5, hz: 60 }] as BoxCol[], y = await yard({ level: 17, boxes, at: { x: ridge(-218), y: WALK + .1, z: -218 } });
  y.fight.dens.add({ id: watch.id, name: watch.name, level: 17, box: watch.box, foes: watch.bands[0]!, walks: watch.walks, nav: new GridNav(y.fight.phys, watch.roof!) }); y.run(1); return y;
}
it('the watch walks its half of the ridge there and back on the boards', async () => {
  const y = await onTheRidge(), men = y.fight.dens.of(watch.id); expect(men.length).toBe(2); let far = 0, back = false, off = 0, low = 999;
  y.run(60, () => { y.hero.teleport({ x: 180, y: 380.6, z: -240 }, 0); const p = men[0]!.pos; far = Math.min(far, p.z); if (far < BEAT.to.z + 1.5 && p.z > BEAT.from.z - 2) back = true; for (const m of men) { off = Math.max(off, Math.abs(m.pos.x - ridge(m.pos.z))); low = Math.min(low, m.pos.y); } return back; });
  expect(far).toBeLessThan(BEAT.to.z + 1.5); expect(back, 'and back').toBe(true); expect(off).toBeLessThan(1.5); expect(low).toBeGreaterThan(WALK - .3); expect(men.some((m) => m.awake)).toBe(false);
}, 60_000);
it('they fight up there and neither steps off the boards by himself, wherever he stands on it', async () => {
  for (const z of [-186, -194, -202]) {
    const y = await onTheRidge(), men = y.fight.dens.of(watch.id), at = { x: ridge(z), y: WALK + .05, z }; let low = 999, woke = false;
    y.run(20, () => { y.fighter.hp = y.fighter.maxHp; y.hero.teleport(at, 0); woke ||= men.every((m) => m.awake); for (const m of men) low = Math.min(low, m.pos.y); return false; });
    expect(woke, `at ${z} they see him`).toBe(true); expect(low, `at ${z}`).toBeGreaterThan(WALK - .4); expect(men.every((m) => m.alive)).toBe(true);
  }
}, 120_000);
