// Somebody who only ever goes straight at the next corner the arrow shows, over the floors the enemies walk on (road.test.ts, road-all.test.ts).
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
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

export const nav = new TileNav(), ways = new Ways(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${now.city}.ways`))).buffer); for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
// (the gates that are shut, as the city shuts them)
for (const w of [...closed(CARDS, () => false), ...CARDS.filter((c) => c.open).flatMap((c) => (c.ways ?? []).filter((x) => locked(x, () => false)))]) { const { min, max, on } = shuts(gateSolid(w)); nav.close(min, max, '', on); }
// (and what the two parts of the road have put up of their own, railings and walls)
for (const q of [north({ phone: false }), stair({ phone: false })].flatMap((s) => s.ground.solids)) if (!q.edge && q.tone !== 'floor') { const { min, max, on } = shuts(q); nav.close(min, max, '', on); }
export const spot = (id: string, name: string): Vec => ({ ...CARDS.find((c) => c.id === id)!.spots[name]!.at }), gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** where he comes to, who starts at `from` and only ever goes straight at the arrow's next corner */
export async function follows(from: Vec, goal: Vec, /** where he stops, if not at the goal itself */ till = goal): Promise<{ left: number; steps: number; names: string[]; at: Vec }> {
  const hero = { pos: { ...from }, grounded: true }, mmo = new Mmo(), names: string[] = []; mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
  const run = await part.begin({ game: { hero }, mmo, fight: { nav }, visit: { quests: { done: () => false } } } as never), dt = 0.25; let steps = 0;
  for (; steps < 6000 && gap(hero.pos, till) > 3; steps++) {
    run!.tick!(dt); nav.work(1e6); const [r] = mmo.roads; if (r?.name && names.at(-1) !== r.name) names.push(r.name);
    const to = r?.at ?? goal, d = Math.hypot(to.x - hero.pos.x, to.z - hero.pos.z) || 1, go = Math.min(d, .5), p = { x: hero.pos.x + (to.x - hero.pos.x) / d * go, y: hero.pos.y + (to.y - hero.pos.y) / d * go, z: hero.pos.z + (to.z - hero.pos.z) / d * go };
    // (he stands on what is under him there: within a step or two of where he was)
    const on = nav.nearest(p, 1.2) ?? nav.nearest(p, 2.2);
    /* (a corner of the way itself half a metre on he may always take: on the turn of a steep stair the straight line across is none) */ if (on && (nav.lineClear(hero.pos, on) || (gap(on, to) < .1 && gap(hero.pos, on) < 1))) hero.pos = on;
  }
  return { left: gap(hero.pos, goal), steps, names, at: hero.pos };
}
