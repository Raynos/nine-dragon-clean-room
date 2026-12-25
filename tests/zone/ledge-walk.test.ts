// The real body on the city's real ground, after nothing but the arrow and with steps aside: it gets him off the ledge under Dragon Gate Square. A way round the wall ended as soon as the wall lay 3 m behind him,
// the arrow turned him back to it, and so he went to and fro there for good (2 of 15 such walks, 25 December 2026)
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { besideSteps, inCity, STOOP } from '../../src/districts/red-door/doorway';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { M } from '../../src/metrics';
import { Mmo } from '../../src/mmo/state';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { Wide, WIDE } from '../../src/ways/wide';
import * as bake from '../../src/zone/city/bake';
import { bodyOf, type Row } from '../../src/zone/city/bodies';
import { EVERY } from '../../src/zone/city/district';
import { shuts } from '../../src/zone/city/edge';
import { unpackLand } from '../../src/zone/city/land';
import type { Shapes } from '../../src/zone/city/shapes';
import { undress } from '../../src/zone/city/undress';
import part from '../../src/zone/open/road';
type V = { x: number; y: number; z: number };
const zipped = (file: string): ArrayBuffer => new Uint8Array(gunzipSync(readFileSync(file))).buffer;
const SHAPES = import.meta.glob<Shapes>('../../src/districts/*/shapes.ts', { import: 'shapes' }), FLOORS = import.meta.glob<{ floors(): Solid[] }>('../../src/districts/*/floors.ts'), BODIES = import.meta.glob<readonly Row[]>('../../src/zone/city/bodies/*/*.json', { import: 'default' });
/** everything that is solid (the city's blocks, what each open district sets in, the land), and the floors as the page has them */
async function ground() {
  const all = new TileNav(), ways = new Ways(zipped(`src/zone/city/ways/${now.city}.ways`)); for (const id of ways.ids) { const t = ways.tile(id); if (t) all.put(id, t); }
  const file = JSON.parse(gunzipSync(readFileSync(`.vite/films/${now.file.split('/').pop()!}`)).toString()) as Packed; undress(file, EVERY); const set: Solid[] = [], solids = [...builtCity(file, places as never).geo.solids] as Solid[], add = (more: readonly Solid[]): void => { for (const b of more) if (!b.edge) solids.push(b); }, { placed } = bake as unknown as { placed?: (m: unknown) => Solid[] };
  for (const { id, open } of EVERY) if (open) { const made = (await SHAPES[`../../src/districts/${id}/shapes.ts`]?.())?.({ phone: false }), its = made ? (placed ? placed(made) : (made.ground.solids ?? []).filter((b) => !b.edge)) : []; set.push(...its); add(its); }
  for (const get of Object.values(FLOORS)) add((await get()).floors()); for (const [f, get] of Object.entries(BODIES)) if (f.includes(`/${now.city}/`)) add((await get()).map(bodyOf)); solids.push(...STOOP.map((b) => ({ ...inCity(b), tone: 'wall' }) as Solid));
  const place = new Place(await Physics.create(), { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }), { phys } = place; for (const [, tris] of unpackLand(zipped(`src/zone/city/land/${now.city}.land`))) phys.addStatic([], tris); phys.step(); phys.refreshQueries();
  for (const id of ways.ids) all.gates(id, ways.gates(id)); const own = new TileNav(); for (const b of set) { const { min, max, on, core } = shuts(b); if (max.y > min.y) for (const n of [all, own]) n.close(min, max, '', on, core); } for (const n of [all, own]) besideSteps(n);
  return { place, all, own, ways };
}
/** s from one step aside to the next, and where he starts: the two that never ended */ const WALKS: readonly (readonly [every: number, from: V])[] = [[2, { x: 73.5, y: 250, z: 136 }], [2.6, { x: 70, y: 250, z: 142.5 }]];
it('gets off the ledge under Dragon Gate Square, with steps aside', { skip: !existsSync(`.vite/films/${now.file.split('/').pop()!}`), timeout: 240_000 }, async () => {
  const { place, all, own, ways } = await ground(), ends: string[] = [];
  for (const [every, s] of WALKS) {
    for (const id of own.loaded) own.drop(id); const h = new Climber(place, { x: s.x, y: s.y + .12, z: s.z }, 0), pad = new CodePad(), mmo = new Mmo(); h.roams = true; mmo.log('test', [{ id: 'm2', name: 'Q', kind: 'main', state: 'running', lines: [], at: { x: 4.3, y: 226, z: 94.6 } }]);
    const round = new Wide(own, ways, WIDE.reach); while (!round.tick(h.pos)); const run = (await part.begin({ game: { hero: h }, mmo, fight: { nav: { far: own, trips: all.trips }, phys: place.phys }, visit: { quests: { done: () => true } } } as never))!;
    let t = 0, yaw = every === 2 ? 1 : 5, on = false; for (; t < 90; t += M.tick) {
      round.tick(h.pos); run.tick!(M.tick); if (h.pos.y < 243 || h.pos.x < 50) { on = true; break; } const a = mmo.roads[0]?.at ?? null, d = a ? Math.hypot(a.x - h.pos.x, a.z - h.pos.z) : 0, u = t % every, look = { yaw: yaw + Math.PI, pitch: 0 }; pad.now += M.tick; pad.move.x = pad.move.y = 0;
      if (a && d > .15) { let want = Math.atan2(a.x - h.pos.x, a.z - h.pos.z); if (t > 1 && u < 1.5 / 3.5) want += Math.floor(t / every) % 2 ? 1.5 : -1.5; const o = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)); yaw += Math.sign(o) * Math.min(Math.abs(o), 10 * M.tick); look.yaw = yaw + Math.PI; if (Math.abs(o) < 1.2) pad.world(Math.sin(yaw) * .8, Math.cos(yaw) * .8, look); }
      h.tick(pad, look); place.phys.step();
    }
    run.end?.(); if (!on) ends.push(`from ${s.x} ${s.z}, aside every ${every} s: after ${t.toFixed(0)} s he is still at ${h.pos.x.toFixed(1)} ${h.pos.y.toFixed(1)} ${h.pos.z.toFixed(1)}`);
  }
  expect(ends).toEqual([]);
});
