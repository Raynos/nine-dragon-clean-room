// The scrap yard (src/districts/scrap-yard): nobody stands or walks in something solid, the hill can be climbed block by block, the claw never comes down on whoever stands on top, and it costs what it may.
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/scrap-yard/card';
import { HEIGHT, TURN, works } from '../../src/districts/scrap-yard/claw';
import { people } from '../../src/districts/scrap-yard/people';
import { ground, shapes } from '../../src/districts/scrap-yard/shapes';
import { BLOCKS, HILL, ROUND, steps, WAY, Y } from '../../src/districts/scrap-yard/where';
import { zone } from '../../src/districts/scrap-yard/zone';
import { RINGS, railSolids, TOWER } from '../../src/districts/tower-rail';

const walls = ground().filter((s) => s.tone !== 'floor');
const into = (p: Vec, r: number, list: readonly Solid[] = walls): Solid | undefined => list.find((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, x = p.x - b.x, z = p.z - b.z; return Math.abs(x * Math.cos(a) - z * Math.sin(a)) < b.hx + r && Math.abs(x * Math.sin(a) + z * Math.cos(a)) < b.hz + r && b.y + b.hy > p.y + .3 && b.y - b.hy < p.y + 1.8; });
const along = (line: readonly Vec[], r: number): string[] => line.slice(1).flatMap((b, i) => Array.from({ length: 21 }, (_, k): Vec => { const a = line[i]!, t = k / 20; return { x: a.x + (b.x - a.x) * t, y: a.y, z: a.z + (b.z - a.z) * t }; }).filter((p) => into(p, r)).map((p) => `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`));

it('puts nobody into something solid, and lets everybody by', () => {
  expect(people.stands.filter((p) => into(p.at, .2)).map((p) => p.id)).toEqual([]); for (const r of people.rounds) expect(along(r.along, .25), r.id).toEqual([]); for (const [name, { at }] of Object.entries(card.spots)) expect(into(at, .25), name).toBeUndefined();
  for (const c of zone.camps) for (const f of c.bands.flat()) { expect(into(f.at, .4), `${c.id} ${f.own?.name}`).toBeUndefined(); expect(f.own).toBeDefined(); expect(f.at.x > c.box!.min.x && f.at.x < c.box!.max.x && f.at.z > c.box!.min.z && f.at.z < c.box!.max.z, c.id).toBe(true); }
  for (const way of [WAY, ROUND]) expect(along(way.map(([x, z]) => ({ x, y: Y, z })), .5)).toEqual([]);
});
it('has a hill one can climb: each block a leap higher than the last and right beside it, with room to stand and to come up, and the top beside the last', () => {
  const all = steps(); expect(all).toHaveLength(BLOCKS.many); let was = 0;
  for (const [i, q] of all.entries()) { expect(q.top - was).toBeLessThan(1.05); was = q.top; const p = all[i - 1]; if (p) expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeLessThan(BLOCKS.half * 2 + .3); const a = q.turn * Math.PI / 180; expect(into({ x: q.x + Math.sin(a) * .5, y: Y + q.top + .02, z: q.z + Math.cos(a) * .5 }, .3), `block ${i + 1}`).toBeUndefined(); }
  const last = all.at(-1)!; expect(Math.abs(HILL.top - last.top)).toBeLessThan(1.05); expect(Math.hypot(last.x - HILL.x, last.z - HILL.z)).toBeLessThan(BLOCKS.half + HILL.plate + .4);
});
it('has a claw that stays over the head of whoever stands on top, and lets go only over the press', () => {
  expect(HEIGHT.hill - HILL.top).toBeGreaterThan(2.6); for (let t = 0; t < TURN.all * 2; t += .05) { const { swing, high, ram, holds } = works(t); if (high < HEIGHT.hill - .1) expect(swing).toBeGreaterThan(.98); if (ram > .1) expect(high).toBeGreaterThan(HEIGHT.press + 3); if (holds && swing < .02) expect(high).toBeGreaterThan(HILL.top + 2.6); }
});
it('has a rail round the drop on every gallery, open only where the stair comes in, and there wide enough for him', () => {
  for (const ring of Object.values(RINGS)) {
    const bars = railSolids(ring), at = (deg: number, r: number, x = 0): Vec => { const a = deg * Math.PI / 180; return { x: TOWER.x + Math.sin(a) * r + Math.cos(a) * x, y: ring.y, z: TOWER.z + Math.cos(a) * r - Math.sin(a) * x }; };
    for (const [deg, side] of ring.landings) for (const x of [-.5, .1, .8]) expect(along([at(deg, 19, x * side), at(deg, 23, x * side)], .2), `${ring.y} m, ${deg} degrees`).toEqual([]);
    const open = Array.from({ length: 720 }, (_, i) => i / 2).filter((deg) => !into(at(deg, TOWER.rail / Math.cos(((deg % 15) - 7.5) * Math.PI / 180)), .02, bars)); for (const deg of open) expect(ring.landings.some(([d]) => Math.abs(d - deg) < 4), `${ring.y} m, ${deg} degrees`).toBe(true);
  }
});
it('is drawn by the worker, and costs little', async () => {
  const made = await shapes({ phone: false }), { look, lamps, solids, prints } = made; expect(() => structuredClone({ lamps, solids, prints, ground: made.ground })).not.toThrow();
  const n = [...Object.values(look!.shapes), look!.green, look!.cloth, look!.awnings, look!.goods].reduce((q, s) => q + (s?.triangles ?? 0), 0); console.log('triangles', n, 'lamps', lamps!.length); expect(n).toBeLessThan(250_000); for (const l of lamps!) expect(l.at.every(Number.isFinite)).toBe(true);
}, 60_000);
