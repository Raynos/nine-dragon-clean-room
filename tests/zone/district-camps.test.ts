// The camps of the big city's districts: everybody stands on the open road, in his own camp, and none where somebody arrives.
import type { Vec } from '../../src/core/hook';
import { expect, it } from 'vitest';
import { card } from '../../src/districts/west-market/card';
import { HALF, outOf } from '../../src/districts/west-market/where';
import { zone } from '../../src/districts/west-market/zone';
import { eliteOf } from '../../src/zone/grounds';
import { zone as hum } from '../../src/districts/hum-street/zone';
import { EDGE, FROM, FRONT, LINK, STEPS } from '../../src/districts/hum-street/where';
import { zone as drowned } from '../../src/districts/drowned-market/zone';
import { people as market } from '../../src/districts/drowned-market/people';
import { ring } from '../combat/ring';

it('West Market: two gangs and a patrol on the open road, inside the district, away from the bridge\'s end where he comes in', () => {
  expect(zone.id).toBe(card.id); expect(zone.camps.length).toBeGreaterThan(1); const { min, max } = card.box, come = card.spots.bridge!.at;
  for (const c of zone.camps) {
    expect(c.id.startsWith(`${zone.id}.`)).toBe(true); expect(Math.hypot(c.mark.x - come.x, c.mark.z - come.z), c.name).toBeGreaterThan(9); expect(come.x > c.box.max.x || come.z > c.box.max.z, 'they do not see him at once').toBe(true);
    for (const b of c.bands) { expect(b.length).toBeGreaterThanOrEqual(3); expect(b.some(eliteOf)).toBe(!!c.hard); for (const { at } of b) { if (c.walks) { const { by } = c.walks, to = outOf(at.x + by.x, at.z + by.z); expect(to.q).toBeLessThan(HALF); expect(to.q).toBeGreaterThan(-HALF - 4.5); expect(at.z + by.z).toBeGreaterThan(c.box.min.z); }
      const { q } = outOf(at.x, at.z); /* (behind the kerb the shelf is as open as the road, one step lower) */ expect(q, `${c.name} ${at.x} ${at.z}`).toBeLessThan(HALF); expect(q).toBeGreaterThan(-HALF - 4.5); expect(at.x > c.box.min.x && at.x < c.box.max.x && at.z > c.box.min.z && at.z < c.box.max.z).toBe(true); expect(at.x > min.x && at.x < max.x && at.z > min.z && at.z < max.z).toBe(true);
      for (const o of b) if (o.at !== at) expect(Math.hypot(o.at.x - at.x, o.at.z - at.z)).toBeGreaterThan(1.1);
    } }
  }
  for (const r of zone.rares) for (const { x, z } of Object.values(r.spots)) { expect(outOf(x, z).q).toBeLessThan(HALF); expect(z > min.z && z < max.z && x > min.x && x < max.x, r.name).toBe(true); expect(Math.hypot(x - card.spots.luk!.at.x, z - card.spots.luk!.at.z)).toBeGreaterThan(20); }
  for (const j of zone.jobs) expect(zone.camps.some((c) => j.counts({ den: c.id, rank: c.hard ? 'elite' : 'common' } as never)), j.name).toBe(true);
});

it('a patrol walks there and back until he comes near, then all of it fights', async () => {
  const r = await ring({ level: 3 }), { fight } = r, set = (x: number, z: number): void => { Object.assign(fight.hero.pos, { x, z }); };
  const box = { min: { x: -14, y: 49, z: -14 }, max: { x: 14, y: 53, z: 14 } }, foes = [{ kind: 'cleaver_boy' as const, at: { x: 10, y: 50, z: -8 } }, { kind: 'cleaver_boy' as const, at: { x: 11.6, y: 50, z: -8 } }]; set(-12, 0);
  fight.dens.add({ id: 'walk', name: 'Patrol', level: 3, box, foes, walks: { by: { x: 0, y: 0, z: 14 }, pace: 1.5, notices: 6 } }); r.run(1);
  const men = fight.dens.of('walk'); expect(men.length).toBe(2); let far = -8, back = false;
  r.run(30, () => { set(-12, 0); const { z } = men[0].pos; far = Math.max(far, z); if (far > 4.5 && z < -5) back = true; return back; });
  expect(far).toBeGreaterThan(4.5); expect(back, 'and back').toBe(true); expect(men.some((m) => m.awake)).toBe(false);
  // (one that lets him by, for he has the paper it asks for)
  fight.dens.passes.add('walk'); set(men[0].pos.x - 4, men[0].pos.z); r.run(1); expect(men.some((m) => m.awake)).toBe(false); fight.dens.passes.delete('walk');
  set(men[0].pos.x - 4, men[0].pos.z); r.run(0.5); expect(men.every((m) => m.awake)).toBe(true);
});
it('a patrol goes on within seconds though there was no way at first: the floor at its far end comes later than its men', async () => {
  const r = await ring({ level: 3 }), { fight } = r, real = fight.nav, stay = (): boolean => { Object.assign(fight.hero.pos, { x: -12, z: 0 }); return false; }; let there = false; stay();
  const nav = { nearest: (p: Vec, d?: number) => real.nearest(p, d), path: (a: Vec, b: Vec) => (there ? real.path(a, b) : null), lineClear: (a: Vec, b: Vec) => there && real.lineClear(a, b) };
  fight.dens.add({ id: 'walk', name: 'Patrol', level: 3, box: { min: { x: -14, y: 49, z: -14 }, max: { x: 14, y: 53, z: 14 } }, foes: [{ kind: 'cleaver_boy', at: { x: 10, y: 50, z: -8 } }], nav, walks: { by: { x: 0, y: 0, z: 14 }, pace: 1.5, notices: 6 } });
  r.run(4, stay); const [man] = fight.dens.of('walk'); expect(Math.abs(man.pos.z + 8)).toBeLessThan(0.3); there = true; r.run(9, stay); expect(man.pos.z).toBeGreaterThan(-6);
});
it('Hum Street: three on the narrow gallery and a crew and a patrol on the bridge, none on the grating or where he comes in, and a rare on the bridge, away from every counter', () => {
  const on = ({ x, z }: { x: number; z: number }): { s: number; out: number } => ({ s: z - FROM, out: FRONT - x });
  // (whether those of the bridge stand clear of its gate: tests/look/hum-street.test.ts)
  for (const c of hum.camps.slice(1)) { expect(c.roof, 'a floor of their own').toBeTruthy(); for (const b of c.bands) { expect(b.length).toBe(c.walks ? 2 : 3); for (const { at } of b) { expect(at.x > c.box.min.x && at.x < c.box.max.x && at.z > c.box.min.z && at.z < c.box.max.z).toBe(true); for (const n of ['stop', 'rise', 'kiu']) expect(Math.hypot(at.x + (c.walks?.by.x ?? 0) - hum.spots![n]!.at.x, at.z + (c.walks?.by.z ?? 0) - hum.spots![n]!.at.z), n).toBeGreaterThan(14); } } }
  for (const c of hum.camps.slice(0, 1)) for (const b of c.bands) { expect(b.length).toBe(b.some(eliteOf) ? 2 : 3); for (const { at } of b) { const { s, out } = on(at); expect(s).toBeGreaterThan(LINK.to + 2); expect(Math.hypot(s - (STEPS.from + STEPS.to) / 2, out - EDGE), 'quiet where one comes up the stair').toBeGreaterThan(12); expect(out).toBeGreaterThan(0.6); expect(out).toBeLessThan(EDGE - 0.6); expect(at.x > c.box.min.x && at.x < c.box.max.x && at.z > c.box.min.z && at.z < c.box.max.z).toBe(true); for (const o of b) if (o.at !== at) expect(Math.hypot(o.at.x - at.x, o.at.z - at.z)).toBeGreaterThan(1.1); } }
  for (const r of hum.rares) for (const p of Object.values(r.spots)) { for (const c of hum.camps) for (const f of c.bands.flat()) expect(Math.hypot(p.x - f.at.x, p.z - f.at.z), c.name).toBeGreaterThan(7); expect(r.roof, 'a floor of his own').toBeTruthy(); for (const n of ['bench', 'noodles', 'radio', 'stop', 'kiu']) expect(Math.hypot(p.x - hum.spots![n]!.at.x, p.z - hum.spots![n]!.at.z), n).toBeGreaterThan(10); }
  for (const j of hum.jobs) expect(hum.camps.some((c) => j.counts({ den: c.id } as never)), j.name).toBe(true);
});
it('Drowned Market: the thieves stand apart in the hall\'s middle, rent men and a patrol up on the ring, ice robbers on the eastern terrace, and nobody of the market among them', () => {
  const mid = drowned.camps[0]!, { min, max } = mid.box; expect(drowned.id).toBe('drowned-market'); expect(drowned.camps.map((c) => c.name)).toEqual(['Tank thieves', 'Rent men', 'Ice robbers', 'Company patrol']);
  expect(mid.bands.map((b) => b.filter(eliteOf).length)).toEqual([0, 0, 1]);
  for (const b of mid.bands) { expect(b.length).toBeGreaterThanOrEqual(3); for (const f of b) { expect(f.own, 'a kind that exists').toBeTruthy(); const { at } = f; expect(Math.hypot(at.x - mid.mark.x, at.z - mid.mark.z)).toBeLessThan(4); expect(at.x > min.x && at.x < max.x && at.y > min.y && at.y < max.y && at.z > min.z && at.z < max.z).toBe(true); for (const o of b) if (o.at !== at) expect(Math.hypot(o.at.x - at.x, o.at.z - at.z)).toBeGreaterThan(1.1); } }
  for (const k of ['stop', 'trader', 'trader-keeper', 'noodles', 'hall']) { const { at } = drowned.spots![k]!; expect(at.x > min.x && at.x < max.x && at.z > min.z && at.z < max.z && at.y < max.y, `${k} is not among them`).toBe(false); }
  expect(drowned.board!.y - mid.mark.y).toBeGreaterThan(30); for (const j of drowned.jobs) if (!j.work) expect(drowned.camps.some((c) => j.counts({ den: c.id, rank: c.hard ? 'elite' : 'common' } as never)), j.name).toBe(true);
  for (const c of drowned.camps.slice(1)) for (const b of c.bands) for (const f of b) {
    // along the whole way: on the ring's floor between its rail and the shops, in the camp's box, and off everybody who lives there
    const by = c.walks?.by ?? { x: 0, y: 0, z: 0 }; expect(!!c.walks).toBe(!!c.hard); expect(b.length).toBeGreaterThanOrEqual(3); expect(b.some(eliteOf)).toBe(!!c.hard); for (const o of b) if (o !== f) expect(Math.hypot(o.at.x - f.at.x, o.at.z - f.at.z)).toBeGreaterThan(1.1);
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const x = f.at.x + by.x * t, z = f.at.z + by.z * t, r = Math.hypot(x - 120, z - 140), who = c.name + ' ' + x.toFixed(1) + ' ' + z.toFixed(1); if (c.id === 'drowned-market.ice') /* the terrace at the eastern bridge's end */ expect(r, who).toBeGreaterThan(68); else { expect(r, who).toBeGreaterThan(25.4); expect(r, who).toBeLessThan(29.4); } expect(x > c.box.min.x && x < c.box.max.x && z > c.box.min.z && z < c.box.max.z, who).toBe(true);
      for (const p of [...market.stands.map((s) => ({ id: s.id, at: s.at })), ...market.rounds.flatMap((g) => g.along.map((at) => ({ id: g.id, at })))]) if (Math.abs(p.at.y - f.at.y) < 2) expect(Math.hypot(p.at.x - x, p.at.z - z), who + ' and ' + p.id).toBeGreaterThan(1.6);
    }
  }
});
