// The way on foot as the arrow shows it: somebody who only ever goes straight at the next corner comes from the square to Red Door and back, over the floors the enemies walk on.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Mmo } from '../../src/mmo/state';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { CARDS } from '../../src/zone/city/district';
import { closed, gateSolid, locked, shuts } from '../../src/zone/city/edge';
import { shapes as stair } from '../../src/districts/stair-to-red-door/shapes';
import { shapes as north } from '../../src/districts/station-road-north/shapes';
import part from '../../src/zone/open/road';

const nav = new TileNav(), ways = new Ways(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${now.city}.ways`))).buffer); for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
// (the gates that are shut, as the city shuts them)
for (const w of [...closed(CARDS, () => false), ...CARDS.filter((c) => c.open).flatMap((c) => (c.ways ?? []).filter((x) => locked(x, () => false)))]) { const { min, max, on } = shuts(gateSolid(w)); nav.close(min, max, '', on); }
// (and what the two parts of the road have put up of their own, railings and walls)
for (const q of [north({ phone: false }), stair({ phone: false })].flatMap((s) => s.ground.solids)) if (!q.edge && q.tone !== 'floor') { const { min, max, on } = shuts(q); nav.close(min, max, '', on); }
const spot = (id: string, name: string): Vec => ({ ...CARDS.find((c) => c.id === id)!.spots[name]!.at }), gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
async function follows(from: Vec, goal: Vec): Promise<{ left: number; steps: number; names: string[]; at: Vec }> {
  const hero = { pos: { ...from }, grounded: true }, mmo = new Mmo(), names: string[] = []; mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
  const run = await part.begin({ game: { hero }, mmo, fight: { nav }, visit: { quests: { done: () => false } } } as never), dt = 0.25; let steps = 0;
  for (; steps < 12000 && gap(hero.pos, goal) > 3; steps++) {
    run!.tick!(dt); nav.work(1e6); const [r] = mmo.roads; if (r?.name && names.at(-1) !== r.name) names.push(r.name);
    const to = r?.at ?? goal, d = Math.hypot(to.x - hero.pos.x, to.z - hero.pos.z) || 1, go = Math.min(d, .5), p = { x: hero.pos.x + (to.x - hero.pos.x) / d * go, y: hero.pos.y + (to.y - hero.pos.y) / d * go, z: hero.pos.z + (to.z - hero.pos.z) / d * go };
    // (he stands on what is under him there: within a step or two of where he was)
    const on = nav.nearest(p, 1.2) ?? nav.nearest(p, 2.2);
    if (on && nav.lineClear(hero.pos, on)) hero.pos = on;
  }
  return { left: gap(hero.pos, goal), steps, names, at: hero.pos };
}
it('leads up from the Night Market, round the railings of its stair', async () => { const up = await follows({ x: 8.2, y: 226.03, z: 88.55 }, spot('dragon-gate', 'stop')); expect(up.left, JSON.stringify(up)).toBeLessThan(3.1); });
it('leads from the square to Red Door, and back', async () => {
  const a = spot('dragon-gate', 'stop'), b = spot('red-door', 'stop'), there = await follows(a, b); expect(there.left, JSON.stringify(there)).toBeLessThan(3.1); expect(there.names).toContain('Station Road'); expect(there.names.at(-1)).toBe('Red Door');
  const back = await follows(b, a); expect(back.left, JSON.stringify(back)).toBeLessThan(3.1);
}, 60_000);
// (at the slab between Temple Street and Lady Sung's street he ran to and fro without end, 23 December 2026: the floors didn't know it)
it('leads from the stair\'s foot over the slab to Lady Sung\'s street and down to the quay, and back', async () => {
  const a = spot('temple-street', 'north'), b = CARDS.find((c) => c.id === 'riverside-street')!.joins![0]!.at, there = await follows(a, b); expect(there.left, JSON.stringify(there)).toBeLessThan(3.1); expect(there.steps).toBeLessThan(1500);
  const back = await follows(b, a); expect(back.left, JSON.stringify(back)).toBeLessThan(3.1);
}, 60_000);
