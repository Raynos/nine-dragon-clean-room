// The felt floors go into every open room: from the street before it there is a way on foot to where one is served, and out again. Without it no foe follows him in, and the arrow knows nothing of the
// room (floors felt before the rooms were cut end at the houses' fronts). Anew: tools/zone/ways.mjs --at x,z for the places it names.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { indoors } from '../../src/districts/dragon-gate/indoors';
import { insides as onTheSquare } from '../../src/districts/dragon-gate/rooms-open';
import { insides, streetRooms } from '../../src/districts/the-well/rooms-open';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { boresWall, type StreetSite } from '../../src/zone/rooms/street/plan';
import type { WorkPoint } from '../../src/zone/rooms/street/work';
import type { Ground } from '../../src/zone/grounds';
import { ROOMS } from '../../src/zone/city/cuts-now';
import { thresholdOf, turnOf } from '../../src/zone/rooms/open/card-room';

/** m before the opening, in the street; m from there to the floor; m of way more than straight there: round the furniture, and not by another door */
const BEFORE = 1.5, NEAR = 0.7, ROUND = 4;
/** m: so near where one is served there is floor. (That place may lie against a bench, where nobody can stand: he is served from up to 0.9 m off. The floors have a point every 0.5 m, and a gap between two pieces of furniture that lets him through may have none.)
 *  m: so much higher is another floor, a bench's top */
const SERVED = 1.2, LEVEL = 0.3;
const before = ([x, y, z]: readonly [number, number, number], turn: number): Vec => { const a = (turn * Math.PI) / 180; return { x: x + Math.sin(a) * BEFORE, y: y + 0.05, z: z + Math.cos(a) * BEFORE }; };
const blocks = import.meta.glob<{ rooms?: readonly StreetSite[]; work?: readonly WorkPoint[] }>('../../src/districts/*/site.ts', { eager: true });
const grounds = import.meta.glob<{ zone: Ground }>('../../src/districts/*/zone.ts');
const eyes = indoors.find((c) => c.id === 'black-eyes')!, inner = insides();
const all: { name: string; from: Vec; to: Vec }[] = [...streetRooms().map((q, i) => ({ name: q.made.line.id, from: before(q.foot, q.turn), to: inner[i]!.at })), { name: 'black-eyes', from: before(thresholdOf(eyes), turnOf(eyes)), to: onTheSquare()[0]!.at }];

/** the floor nearest to a place, on its level, that a way leads to */
function level(nav: TileNav, to: Vec, from: Vec | null): Vec | null {
  const all: Vec[] = []; for (let x = -SERVED; x <= SERVED; x += 0.2) for (let z = -SERVED; z <= SERVED; z += 0.2) { const f = nav.nearest({ x: to.x + x, y: to.y, z: to.z + z }, 0.3); if (f && Math.abs(f.y - to.y) < LEVEL && Math.hypot(f.x - to.x, f.z - to.z) <= SERVED) all.push(f); }
  return all.sort((p, q) => Math.hypot(p.x - to.x, p.z - to.z) - Math.hypot(q.x - to.x, q.z - to.z)).find((f) => !from || nav.path(from, f, 20_000, true)) ?? null;
}
it('from the street into every open room, and out again', async () => {
  const rooms = [...all], todo = new Map(ROOMS.map(r => [r.id, r]));
  // The two original streets have hand-drawn doors and threshold records.
  // The other cuts come from the surveyed wall and its own service point.
  for (const [file, block] of Object.entries(blocks)) {
    const drilled = block.rooms?.filter(boresWall);
    if (!drilled?.length) continue;
    const { zone } = await grounds[file.replace('/site.ts', '/zone.ts')]!();
    for (const q of drilled) {
      expect(todo.get(q.id)?.group, q.id).toBe(q.area);
      todo.delete(q.id);
      const point = block.work!.find(w => w.id === q.id)!;
      const at = zone.inside?.find(o => o.id === q.id)?.at ?? point.at;
      rooms.push({ name: q.id, from: before(q.foot, q.turn), to: at });
    }
  }
  expect(todo.size).toBe(all.length);
  expect([...todo.values()].every(q => q.group === 'the-well' || q.group === 'dragon-gate')).toBe(true);
  const nav = new TileNav(), ways = new Ways(new Uint8Array(gunzipSync(readFileSync(process.env.WAYS_FILE ?? `src/zone/city/ways/${now.city}.ways`))).buffer); for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
  const long = (a: Vec, way: readonly Vec[]): number => way.reduce((s, p, i) => { const q = way[i - 1] ?? a; return s + Math.hypot(p.x - q.x, p.z - q.z); }, 0), bad: string[] = [];
  for (const { name, from, to } of rooms) {
    const a = nav.nearest(from, NEAR), b = level(nav, to, a), at = [to.x, to.y, to.z].map((v) => v.toFixed(1)).join(', '); if (!a) { bad.push(`${name}: no floor in the street before it`); continue; } if (!b) { bad.push(`${name}: no floor at ${at}`); continue; }
    const most = Math.hypot(a.x - b.x, a.z - b.z) + ROUND; for (const [what, p, q] of [['in', a, b], ['out', b, a]] as const) { const way = nav.path(p, q, 20_000, true); if (!way) bad.push(`${name}: no way ${what}, ${at}`); else if (long(p, way) > most) bad.push(`${name}: ${long(p, way).toFixed(1)} m to get ${what}, ${at}`); }
  }
  expect(rooms.length).toBe(ROOMS.length); expect(bad).toEqual([]);
});
