// The first room of the Drains: he gets everywhere on foot, the water takes along whoever stands in the channel and nobody else, and an ordinary player of
// its level beats both gangs with the water running.
import { describe, expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { ORDINARY } from '../../src/combat/bot';
import { card } from '../../src/districts/black-streets/card';
import { zone } from '../../src/districts/black-streets/zone';
import { ground, LEVEL } from '../../src/dungeons/drains';
import { Flood, FLOOD } from '../../src/dungeons/drains/flood';
import { lid, OVER } from '../../src/dungeons/drains/lid';
import { build, SPOTS } from '../../src/dungeons/drains/look';
import { BRIM, water } from '../../src/dungeons/drains/water';
import { DEEP, GAPS, v, wet, Z } from '../../src/dungeons/drains/where';
import { GridNav } from '../../src/foes/nav';
import { open, type Bout } from '../../src/kit/bout';
import { Shape } from '../../src/look/parts/shape';
import { M } from '../../src/metrics';
import { Ring } from '../combat/ring';

const parts = build();
async function room(seed = 1, at = SPOTS.start.at) {
  const s = await open({ id: 'drains', level: LEVEL, yard: () => ({ solids: parts.ground.solids, spawn: v(at.x, at.y, at.z), facing: 0 }) } as unknown as Bout, seed), nav = new GridNav(s.place.phys, parts.box); return { s, nav };
}
const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

describe('the main drain', () => {
  it('has a way on foot to each post, to the hatch and into the side mouth, and past each gap', async () => {
    const { nav } = await room(), to = { ...Object.fromEntries(ground.camps.flatMap((c) => c.bands.flatMap((b, n) => b.map((f, i) => [`${c.id} ${n} ${i}`, f.at])))), hatch: SPOTS.hatch.at, mouth: SPOTS['find mouth'].at, west: v(-4, 0.05, GAPS[0].z1 + 1), east: v(4, 0.05, GAPS[1].z1 + 1) };
    for (const [name, p] of Object.entries(to)) { const end = nav.path(SPOTS.start.at, p)?.at(-1) as { x: number; y: number; z: number } | undefined; expect(end ? flat(end, p) < 1.2 && Math.abs(end.y - p.y) < 0.6 : null, name).toBe(true); }
  });
  it('is warned of, and takes along who stands in the channel, and nobody on a walkway, a step or in the mouth', () => {
    const f = new Flood(), low = v(0, DEEP, 20), dry = [v(3.6, 0.05, 20), v(0, 0.05, 39), SPOTS['find mouth'].at, SPOTS.start.at]; let warned = 0, took = false; const wetted: unknown[] = [];
    for (let t = 0; t < FLOOD.first + 5; t += M.tick) { f.tick(M.tick); if (f.warns > 0) warned += M.tick; took ||= f.takes(low); for (const p of dry) if (f.takes(p)) wetted.push(p); }
    expect(warned).toBeGreaterThan(FLOOD.warns - 0.2); expect(took).toBe(true); expect(wetted).toEqual([]); expect(wet(v(0, 0.05, 20))).toBe(false);
  });
  it('is seen from the walkways as a wave with a crest, and never runs over them', () => {
    const f = new Flood(); while (f.front === null) f.tick(M.tick); while (f.front !== null && f.front > 20) f.tick(M.tick); const z = f.front!, high = Array.from({ length: 60 }, (_, i) => f.over(z - 1 + i * 0.1));
    expect(DEEP + Math.max(...high)).toBeGreaterThan(0.9); expect(f.over(z - 1)).toBeLessThan(0.05); expect(f.over(z + 5)).toBeLessThan(-DEEP); expect(DEEP + BRIM).toBeLessThan(-0.05);
  });
  it('comes again and again, at the same pace', () => { const f = new Flood(), at: number[] = []; for (let t = 0; t < 60; t += M.tick) if (f.tick(M.tick)) at.push(t); expect(at.length).toBe(4); expect(at[2]! - at[1]!).toBeCloseTo(FLOOD.every, 0); });
  it('is won by an ordinary player of its level, with the water running', async () => {
    const out: string[] = []; let won = 0, swept = 0, n = 0;
    for (const c of ground.camps) for (const [b, band] of c.bands.entries()) for (let seed = 1; seed <= 4; seed++) {
      n++; const { s, nav } = await room(seed, v(3.6, 0.05, c.mark.z - 8)), { fight } = s, r = new Ring(fight); fight.fighter.grow(LEVEL - 1, LEVEL - 1); if (!c.hard) fight.most = 0.22; fight.on((e) => { if (e.type === 'thrown') swept++; });
      const w = water({ fight, scene: { add() {}, remove() {} }, sound() {} } as unknown as Game); fight.dens.add({ id: 'd', name: 'x', level: c.level, box: c.box, nav, foes: band }); fight.dens.tick(); for (const f of fight.foes) f.wake();
      r.play(ORDINARY, seed, { hook: true, heavy: true, ranged: false }); let low = fight.fighter.hp; const ok = r.run(100, () => { w.tick!(M.tick); low = Math.min(low, fight.fighter.hp); return fight.fighter.down || !fight.foes.some((f) => f.alive && !f.yielded); }) && !fight.fighter.down; if (ok) won++;
      out.push(`${c.id} ${b} seed ${seed}: ${ok ? 'won' : fight.fighter.down ? 'down' : 'late'} ${fight.time.toFixed(0)} s, lowest ${Math.round((100 * low) / fight.fighter.maxHp)} %`);
    }
    if (process.env.SAYS) console.log(`${out.join('\n')}\nthrown ${swept}`); expect(won, out.join('\n')).toBeGreaterThanOrEqual(n - 2); expect(swept).toBeGreaterThan(n / 2);
  }, 120_000);
  it('is entered by a lid as flat as the street, where the way down is and nothing hidden is in reach', () => {
    const s = new Shape(), hatch = card.spots.hatch!.at; lid(s, [hatch.x, hatch.y, hatch.z], 0); expect(s.triangles).toBeGreaterThan(100); expect(OVER).toBeLessThan(0.05);
    expect(zone.ways).toEqual([expect.objectContaining({ from: 'hatch', to: 'the-drains', after: 'm6' })]); expect(ground.ways![0]!.spot).toBe(`${card.id}/hatch`);
    for (const h of zone.finds!.hidden) expect(flat(h.on!.at, hatch), h.id).toBeGreaterThan(1.5);
  });
  it('runs nowhere else', () => { expect(wet(v(0, DEEP, Z.drain - 1))).toBe(false); });
});
