// Does what holds him match what he sees? The same rays from every floor he gets to on foot (ROOFS=1: from every floor there is, roofs and all; WHOLE=1: no rays, but every side of every solid and every large drawn thing by itself, in m2, for whoever climbs and flies) against all that is solid and against all that is
// drawn, in one district with its neighbours as they stand in the game:
//
//   ONLY=<id> node_modules/.bin/vitest run --reporter=dot tests/zone/bounds.test.ts       a minute or two a district; the answer: .vite/bounds/<id>.txt
//
// ghosts   solid, and nothing drawn there: he runs into nothing (a hidden house of the city whose district draws its front elsewhere, a district's own unseen wall)
// through  drawn at two heights of his body, and nothing solid there: he walks or climbs through it
// behind   places from which he sees walls from their back, where nothing is drawn: he has got behind the city's front, or into a house
// air      floors he stands on where none is drawn
//
// BAKE=1 gives a body to what he walks through (tools/zone/find-bodies.ts) and writes src/zone/city/bodies/<city>/<id>.json, for that district and with none of its old ones; run it once more without
// BAKE to see what is left. A thing gets one only if it is drawn on the phone too, and both before and after the missions.
// With WHOLE=1 BAKE=1 adds to src/zone/city/unseen/<city>/<id>.json what of the city stands there unseen (none that somebody walks on). First that, then the bodies
// The game as it is for whoever has just begun; DONE=1: for whoever has finished everything. Without ONLY it checks the loaded walls and skips the district survey. It doesn't know people, nor what a story sets up later, and it leaves out the unseen edges (src/core/physics.ts).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type RAPIER from '@dimforge/rapier3d-compat';
import R from '@dimforge/rapier3d-compat';
import * as THREE from 'three/webgpu';
import { beforeAll, expect, test, vi } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { cellMid } from '../../src/core/space';
import { M } from '../../src/metrics';
import { kindOfPiece } from '../../src/page/kinds';
import { builtCity, type Packed } from '../../src/page/city-file';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { housesOf } from '../../tools/zone/baked-houses';
import { CARDS, EVERY, forgetsLook, inside, laters, looksOf, settle, spread, type Asked, type Box, type Card, type Looks } from '../../src/zone/city/district';
import { unpackLand, type Land } from '../../src/zone/city/land';
import { undress } from '../../src/zone/city/undress';
import { bodyOf, hollows, type Row } from '../../src/zone/city/bodies';
import { cutRooms, roomOf } from '../../src/zone/city/cut';
import { ROOMS } from '../../src/zone/city/cuts-now';
import { shuts } from '../../src/zone/city/edge';
import { roofSolids, type RoofRow } from '../../src/zone/city/roofs';
import { beside, bodiesFor, piecesOf, type Piece } from '../../tools/zone/find-bodies';
import { dropsIn } from '../../tools/zone/find-drops';
import { spotsOf } from '../../tools/zone/find-floors';
import { areasOf } from '../../tools/zone/find-rails';

vi.mock('../../src/look/pictures', () => ({ compressed: async () => new THREE.Texture(), pictureAt: async () => new THREE.Texture() }));
const ROUND = 12, { env } = process, path = env.CITY ?? `.vite/films/${now.file.split('/').pop()!}`, only = env.ONLY?.split(',') ?? [];
const zipped = (file: string): ArrayBuffer => new Uint8Array(gunzipSync(readFileSync(file))).buffer;
const isOpen = (c: Card): boolean => !!(c.open || laters(c).some((l) => l.card.open)), tried = CARDS.filter((c) => only.includes(c.id));
const meet = (a: Box, b: Box, by = ROUND): boolean => (['x', 'y', 'z'] as const).every((k) => a.min[k] - by < b.max[k] && b.min[k] < a.max[k] + by);
const round = (card: Card): Card[] => CARDS.filter((c) => c === card || (isOpen(c) && areasOf(card).some((a) => areasOf(c).some((b) => meet(a, b)))));
let solids: Solid[] = [], land: Land, nav: TileNav;
beforeAll(() => {
  // (a look is loaded whole, as in the game, for what is solid in it. Its shapes come off the disk; what it paints and its pictures are nothing here)
  const web = globalThis.fetch, nothing: unknown = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator || k === 'then' ? undefined : nothing), apply: () => nothing, set: () => true });
  const canvas = (): unknown => ({ width: 4, height: 4, style: {}, getContext: () => nothing, addEventListener: () => {} });
  vi.stubGlobal('Image', class { width = 4; height = 4; onload?: () => void; set src(_: string) { queueMicrotask(() => this.onload?.()); } addEventListener(on: string, f: () => void): void { if (on === 'load') queueMicrotask(f); } async decode(): Promise<void> {} });
  vi.stubGlobal('addEventListener', () => {}); vi.stubGlobal('document', { createElement: canvas, createElementNS: canvas, addEventListener: () => {}, fonts: { load: async () => [], ready: Promise.resolve(), add: () => {} } });
  vi.stubGlobal('fetch', async (what: string | URL | Request, how?: RequestInit) => { const at = String(what instanceof Request ? what.url : what); return at.startsWith('/') ? new Response(readFileSync(`.${at.split('?')[0]!}`)) : web(what, how); });
  vi.spyOn(THREE.ImageLoader.prototype, 'load').mockImplementation((_, done) => { const c = canvas() as HTMLImageElement; done?.(c); return c; });
  // The room swap below needs the city's walls even when no district was selected.
  if (!existsSync(path) || (env.BAKE && !tried.length)) return;
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed;
  undress(file);
  solids = builtCity(file, places as never).geo.solids as Solid[];
  // The unseen ledger keys original blocks. Preserve the uncut inputs
  // when generating it or fitting new bodies. During inspection match
  // early.ts in order, including the intact wall and its cut pieces.
  if (!(env.BAKE && env.WHOLE)) hollows(solids);
  if (!env.BAKE) expect(cutRooms(solids, ROOMS).left).toEqual([]);
  if (!tried.length) return;
  solids.push(...roofSolids(JSON.parse(readFileSync(`src/zone/city/roofs/${now.city}.json`, 'utf8')) as RoofRow[], file.palette, EVERY));
  land = unpackLand(zipped(`src/zone/city/land/${now.city}.land`)); const ways = new Ways(zipped(`src/zone/city/ways/${now.city}.ways`)); nav = new TileNav(); for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
}, 240_000);
/** what becomes solid only when the page begins (`begin` of its look), because the lens has to pass through it */
const LATER: Readonly<Record<string, () => Promise<readonly Solid[]>>> = { 'coffin-row': async () => (await import('../../src/districts/coffin-row/life')).bodies() };
const near = (b: Solid, areas: readonly Box[]): boolean => { const e = Math.hypot(b.hx, b.hy, b.hz) + ROUND; return areas.some(({ min, max }) => b.x + e > min.x && b.x - e < max.x && b.y + e > min.y && b.y - e < max.y && b.z + e > min.z && b.z - e < max.z); };
// The same stream may contain an open classroom and a shop whose
// building is still closed. Preserve both sets of walls for a return.
function active(W: Physics, cards: readonly Pick<Card, 'id'>[]): (b: Solid) => boolean {
  for (const c of cards) W.openRoom(roomOf(c.id), true);
  return b => !W.absent(b);
}
test.runIf(!env.BAKE && existsSync(path))('only a loaded group exchanges its whole walls for the cut ones', async () => {
  const world = await Physics.create();
  try {
    const marked = solids.filter(b => b.room?.startsWith('cut '));
    if (!ROOMS.length) { expect(marked).toHaveLength(0); return; }
    const first = marked.find(b => !b.since)!.room!, group = ROOMS.find(r => roomOf(r.group) === first)!.group;
    const intact = marked.filter(b => !b.since);
    expect(intact.length).toBeGreaterThan(0);
    expect(marked.filter(active(world, []))).toEqual(intact);
    const chosen = marked.filter(active(world, [{ id: group }]));
    expect(chosen.filter(b => b.room !== first)).toEqual(intact.filter(b => b.room !== first));
    expect(chosen.filter(b => b.room === first)).toEqual(marked.filter(b => b.room === first && b.since));
    const control = solids.find(b => !b.room && !b.hollow)!;
    expect(world.absent(control)).toBe(false);
    world.openRoom(first, false);
    expect(marked.filter(active(world, []))).toEqual(intact);
  } finally { world.world.free(); }
});
interface Drawn { triangles: number; build(): THREE.BufferGeometry }
/** m: how far a ray goes; how far drawn and solid may lie apart; how near something of the other kind excuses it (the bars of a railing, a stall's legs); how high over the floor; how many ways */
const FAR = 3.5, APART = .45, BY = .4, HIGH = [.5, 1.05, 1.55] as const, WAYS = 16, f1 = (v: number): string => v.toFixed(1), at3 = (p: Vec): string => `${f1(p.x)}, ${f1(p.y)}, ${f1(p.z)}`;

interface Meshed { verts: Float32Array; idx: Uint32Array; name: string }
/** cloth, leaves, puddles and light have no body */ const SOFT = /cloth|green|leaf|awning|damp|wet|puddle|lens|smoke|glow|lines|candle/i;
/** all that a district draws, in the city's metres. Things that arrive by themselves (byHand) are waited for */
async function meshes(looks: Looks, id: string, clip: Box): Promise<Meshed[]> {
  const { at = { x: 0, y: 0, z: 0 }, look = {}, things = [] } = looks, out: Meshed[] = [], one = new THREE.Matrix4(), v = new THREE.Vector3(), count = (): number => { let n = 0; for (const t of things) t.traverse(() => { n++; }); return n; };
  for (let was = -1, same = 0; same < 4;) { const n = count(); same = n === was ? same + 1 : 0; was = n; await new Promise((r) => { setTimeout(r, 120); }); }
  const lay = (g: THREE.BufferGeometry, name: string, m?: THREE.Matrix4): void => {
    const p = g.getAttribute('position'), ix = g.index; if (!p) return; const verts = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); verts[i * 3] = v.x + at.x; verts[i * 3 + 1] = v.y + at.y; verts[i * 3 + 2] = v.z + at.z; }
    const idx: number[] = [], n = ix ? ix.count : p.count; for (let t = 0; t + 2 < n; t += 3) { const k = [0, 1, 2].map((e) => (ix ? ix.getX(t + e) : t + e)); if ((['x', 'y', 'z'] as const).every((ax, e) => k.some((q) => verts[q * 3 + e]! > clip.min[ax]) && k.some((q) => verts[q * 3 + e]! < clip.max[ax]))) idx.push(...k); }
    if (idx.length) out.push({ verts, idx: Uint32Array.from(idx), name });
  };
  const { shapes = {}, movers = [], ...rest } = look as { shapes?: Record<string, Drawn>; movers?: readonly { shape: Drawn; at(s: number, m: THREE.Matrix4): void }[] } & Record<string, unknown>;
  for (const [k, q] of [...Object.entries(shapes), ...Object.entries(rest).filter(([, q]) => q && typeof (q as Drawn).build === 'function') as [string, Drawn][]]) if (q.triangles) lay(q.build(), `${id}/${k}`);
  movers.forEach((q, i) => { if (!q.shape?.triangles) return; const m = new THREE.Matrix4(); q.at(0, m); lay(q.shape.build(), `${id}/mover ${i}, cloth`, m); });
  for (const t of things) { t.updateMatrixWorld(true); t.traverse((o) => { const q = o as THREE.InstancedMesh; if (!q.isMesh || !q.geometry) return; const name = `${id}: ${q.name || q.parent?.name || t.name || 'thing'}`; if (!q.isInstancedMesh) return lay(q.geometry, name, q.matrixWorld); for (let i = 0; i < q.count; i++) { q.getMatrixAt(i, one); lay(q.geometry, name, one.premultiply(q.matrixWorld)); } }); }
  return out;
}
const UNSEEN = `src/zone/city/unseen/${now.city}`, BODIES = `src/zone/city/bodies/${now.city}`, oldOf = (id: string): Set<string> => new Set((existsSync(`${BODIES}/${id}.json`) ? JSON.parse(readFileSync(`${BODIES}/${id}.json`, 'utf8')) as Row[] : []).map(([x, y, z]) => `${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`));
/** every place that is named anywhere in these: people, camps, finds, spots */
function placesIn(what: unknown, seen = new Set<unknown>(), deep = 0): Vec[] {
  if (!what || typeof what !== 'object' || seen.has(what) || deep > 7 || what instanceof THREE.Object3D || ArrayBuffer.isView(what)) return []; seen.add(what); const q = what as Record<string, unknown>;
  if (typeof q.x === 'number' && typeof q.y === 'number' && typeof q.z === 'number') return 'hx' in q ? [] : [{ x: q.x, y: q.y, z: q.z }];
  return Object.values(q).flatMap((v) => placesIn(v, seen, deep + 1));
}
/** where the stories of the city put somebody or send him */ const TOLD = import.meta.glob<object>(['../../src/one/stories/*/*.ts', '../../src/one/m*/{where,marks,places,sites}.ts']);
const PEOPLE = import.meta.glob('../../src/districts/*/{people,zone,open,finds,lives,trouble,work}.ts');

/** the largest thing that is drawn at that point: how much of it one sees from the side, and its size */
function sizeAt(all: readonly Piece[], q: Vec): { m2: number; is: string; source?: string; row?: Row } {
  let m2 = 0, is = 'many small ones', source: string | undefined, row: Row | undefined;
  for (const { row: r, name } of all) {
    const a = 4 * Math.max(r[3], r[5]) * r[4];
    if (a > m2 && a < 400 && beside(r, { x: q.x, y: q.y - .5, z: q.z }, .1, 1.1) < .12) {
      m2 = a;
      source = name;
      row = r;
      is = [r[3], r[4], r[5]].map((v) => (v * 2).toFixed(1)).join(' x ');
    }
  }
  return { m2, is, source, row };
}
/** every floor of the city's map in these boxes, on foot or not */
function* everyFloor(areas: readonly Box[]): Generator<number> { for (const id of nav.loaded) for (let i = 0; i < nav.tile(id)!.cm.length; i++) { const f = nav.code(id, i), p = nav.point(f); if (areas.some(({ min, max }) => p.x > min.x && p.x < max.x && p.y > min.y - 1 && p.y < max.y && p.z > min.z && p.z < max.z)) yield f; } }

test.each(tried.map((c) => [c.id, c] as const))('%s', async (_, card) => {
  const as = (over: boolean): void => settle(() => over); as(true); const later = round(card).flatMap((c) => c.covers ?? []); as(!!env.DONE && !env.BAKE);
  const areas = areasOf(card), s = M.cellSize / 2, cards = round(card), hidden = cards.flatMap((c) => c.covers ?? []), W = await Physics.create(), D = await Physics.create();
  const whose = new Map<RAPIER.Collider, { from: string; b: Solid }>(), shown = new Map<RAPIER.Collider, string>(), pieces: Piece[] = [], sizes = new Map<RAPIER.Collider, number>(), many = new Map<RAPIER.Collider, number>();
  const solid = (b: Solid, from: string): void => { if (b.edge || b.hollow) return; const body = W.addStatic([b]); whose.set(body.collider(0), { from, b }); }, draws = (body: RAPIER.RigidBody, name: string): void => { if (body.numColliders()) shown.set(body.collider(0), name); };
  // Each loaded look opens just its own room group. Pieces of a house
  // still disappear with its original wall under the district cover.
  const present = active(W, cards);
  for (const b of solids) if (near(b, areas) && present(b)) {
    const at = spread(b.was ?? b), bare = hidden.some((h) => inside(at, h)) && (!env.BAKE || later.some((h) => inside(at, h)));
    solid(b, bare ? 'city, hidden' : 'city');
    if (!bare) draws(D.addStatic([{ ...b, hollow: undefined }]), 'city');
  }
  for (const [id, tris] of land) { const { x, y, z } = cellMid(id); if (areas.some((a) => meet(a, { min: { x: x - s, y: y - s, z: z - s }, max: { x: x + s, y: y + s, z: z + s } }))) { W.addStatic([], tris); draws(D.addStatic([], tris), 'land'); } }
  const clip = { min: { x: Math.min(...areas.map((a) => a.min.x)) - ROUND, y: Math.min(...areas.map((a) => a.min.y)) - ROUND, z: Math.min(...areas.map((a) => a.min.z)) - ROUND }, max: { x: Math.max(...areas.map((a) => a.max.x)) + ROUND, y: Math.max(...areas.map((a) => a.max.y)) + ROUND, z: Math.max(...areas.map((a) => a.max.z)) + ROUND } };
  // (as whoever has just begun sees it; for the bake a thing is drawn if it is drawn before or after the missions, and solid likewise)
  for (const c of cards) for (const over of env.BAKE ? [false, true] : [!!env.DONE]) {
    as(over); forgetsLook(c.id); const looks = await looksOf(c.id, { phone: false, done: () => over }), { at = { x: 0, y: 0, z: 0 }, ground } = looks, old = env.BAKE && c === card ? oldOf(c.id) : null;
    for (const b of [...ground?.solids ?? [], ...await LATER[c.id]?.() ?? []]) { const q = { ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z }; if (near(q, areas) && !old?.has(`${q.x.toFixed(2)} ${q.y.toFixed(2)} ${q.z.toFixed(2)}`)) solid(q, c.id); }
    for (const b of ground?.softs ?? []) { const q = { ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z } as unknown as Solid; if (near(q, areas)) solid({ ...q, tone: 'wall' }, `${c.id}, soft`); }
    // (the houses it draws out of a baked file come by the page alone: once 378 solids behind them were taken for unseen)
    if (over === !!env.DONE || env.BAKE) for (const b of housesOf(c.id)) if (near(b, areas)) draws(D.addStatic([b]), `${c.id}: baked houses`);
    for (const { verts, idx, name } of await meshes(looks, c.id, clip)) { const body = D.addStatic([], { verts, idx } as never); draws(body, name); if (!SOFT.test(name)) sizes.set(body.collider(0), idx.length / 3); if (!SOFT.test(name)) pieces.push(...piecesOf(verts, idx, name).filter(({ row: q }) => Math.max(q[3], q[5]) > .25 && q[4] > .25)); }
  }
  as(!!env.DONE && !env.BAKE); for (const p of [W, D]) { p.step(); p.refreshQueries(); }
  const place = new Place(W, { solids: [], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }), from = [...spotsOf(card), ...(card.ways ?? []).map((w) => ({ x: w.at.x - Math.sin(w.facing), y: w.at.y, z: w.at.z - Math.cos(w.facing) }))], { walked } = env.ROOFS ? { walked: everyFloor(areas) } : dropsIn(card, place, nav, from), stands: Vec[] = [], had = new Set<string>(), S = +(env.STEP ?? .9);
  for (const f of walked) { const p = nav.point(f), k = [Math.round(p.x / S), Math.round(p.y / 1.2), Math.round(p.z / S)].join(); if (!had.has(k)) { had.add(k); stands.push(p); } }
  if (env.BAKE && !env.WHOLE) {
    const by: Piece[][] = []; for (const o of [{ phone: false, done: () => true }, { phone: false, done: () => false }, { phone: true, done: () => false }] as Asked[]) { as(o.done!('')); forgetsLook(card.id); by.push((await meshes(await looksOf(card.id, o), card.id, clip)).filter((m) => !SOFT.test(m.name)).flatMap((m) => piecesOf(m.verts, m.idx, m.name))); } forgetsLook(card.id); as(true); const last = Object.values(card.spots).map((q) => q.at); as(false);
    const k = ({ row }: Piece): string => (row.slice(0, 6) as number[]).map((v) => Math.round(v * 20)).join(), [first, ...others] = by, sets = others.map((l) => new Set(l.map(k))), always = first!.filter((p) => sets.every((q) => q.has(k(p))));
    const keeps = [...from, ...last, ...Object.values(card.spots).map((q) => q.at), ...placesIn((await looksOf(card.id, { phone: false, done: () => false })).zone)]; for (const [f, get] of Object.entries(PEOPLE)) if (f.includes(`/${card.id}/`)) keeps.push(...placesIn(await get().catch(() => null)));
    const floors: Vec[] = [], all = new Set<string>(); for (const id of nav.loaded) { const { x, y, z } = cellMid(id); if (!areas.some((a) => meet(a, { min: { x: x - s, y: y - s, z: z - s }, max: { x: x + s, y: y + s, z: z + s } }, 0))) continue; for (let i = 0; i < nav.tile(id)!.cm.length; i++) { const p = nav.point(nav.code(id, i)), q = [Math.round(p.x), Math.round(p.y), Math.round(p.z)].join(); if (!all.has(q)) { all.add(q); floors.push(p); } } }
    if (env.SHOW) { const out: string[] = []; for (const q of env.SHOW.split(';')) { const [x, y, z] = q.split(',').map(Number) as [number, number, number]; out.push(`== ${q}`); for (const { row: r, name } of always) if (beside(r, { x, y: y - .5, z }, 0, 1.8) < .4) out.push(`  ${name} ${(r.slice(0, 7) as number[]).map((v) => v.toFixed(2)).join(' ')}`); } mkdirSync('.vite/bounds', { recursive: true }); writeFileSync('.vite/bounds/show.txt', out.join('\n')); return; }
    const found = bodiesFor(always, floors, keeps, W, D), { left } = found;
    // No way of his is made narrower: the ways are asked for as the game has them, past what the district itself puts up, between its spots, stops, gates and the places its stories name;
    // whatever would stand nearer to one of them than his own width stays out, and is listed
    const told: Vec[] = []; for (const get of Object.values(TOLD)) told.push(...placesIn(await get().then((m) => ({ ...m })).catch(() => null)).filter((p) => areas.some(({ min, max }) => p.x > min.x && p.x < max.x && p.y > min.y - 1 && p.y < max.y && p.z > min.z && p.z < max.z)));
    for (const { from: f, b } of whose.values()) if (!f.startsWith('city') && b.tone !== 'floor') { const { min, max, on } = shuts(b); nav.close(min, max, 'own', on); }
    const ends = [...keeps.slice(0, from.length + last.length), ...told].filter((p, i, l) => nav.nearestId(p, 1.5) >= 0 && l.findIndex((q) => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < 1) === i), line: Vec[] = []; let asked = 0;
    for (const [i, a] of ends.entries()) for (const b of [...ends.slice(0, from.length), ...ends.filter((_, k) => k !== i).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z) - Math.hypot(q.x - a.x, q.y - a.y, q.z - a.z)).slice(0, 4)]) {
      if (a === b) continue; const way = nav.path(a, b); if (!way) continue; asked++; let p: Vec = a; for (const q of way) { const l = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), n = Math.max(1, Math.ceil(l / .3)); for (let k = 0; k < n; k++) line.push({ x: p.x + (q.x - p.x) * k / n, y: p.y + (q.y - p.y) * k / n, z: p.z + (q.z - p.z) * k / n }); p = q; }
    }
    nav.open('own'); const at = new Map<string, Vec[]>(); for (const p of line) { const c = `${Math.floor(p.x / 4)},${Math.floor(p.z / 4)}`, q = at.get(c) ?? []; if (!q.some((o) => Math.abs(o.x - p.x) + Math.abs(o.y - p.y) + Math.abs(o.z - p.z) < .15)) q.push(p); at.set(c, q); }
    const inWay = (r: Row): boolean => { const b = bodyOf(r), { min, max, on } = shuts(b), e = Math.hypot(r[3], r[5]) + 1; for (let i = Math.floor((r[0] - e) / 4); i <= Math.floor((r[0] + e) / 4); i++) for (let j = Math.floor((r[2] - e) / 4); j <= Math.floor((r[2] + e) / 4); j++) for (const p of at.get(`${i},${j}`) ?? []) if (r[7] ? p.x > min.x - .2 && p.x < max.x + .2 && p.y > min.y && p.y < max.y && p.z > min.z - .2 && p.z < max.z + .2 && [[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]].some(([u, v]) => on?.(p.x + u!, p.y, p.z + v!) ?? true) : beside(r, p) < .5) return true; return false; };
    const rows = found.rows.filter((r) => { if (!inWay(r)) return true; left.push({ row: r, name: '', why: 'stands in a way' }); return false; });
    // nobody's way may be shut by them: whatever cuts off floors that he reached before goes again
    const start = from.map((p) => nav.nearestId(p, 2.5)).filter((f) => f >= 0), reach = (): Set<number> => { const his = new Set(start), todo = [...start]; while (todo.length) for (const g of [...nav.beside(todo.pop()!)]) if (g >= 0 && !his.has(g)) { his.add(g); todo.push(g); } return his; }, before = reach();
    // (and into how many parts, that nobody comes from one to the other, the places he starts from fall: a way cut between two stops loses no floor, for he starts at both)
    const parts = (): number => { const his = new Set<number>(); let n = 0; for (const f of start) { if (his.has(f)) continue; n++; his.add(f); const todo = [f]; while (todo.length) for (const g of [...nav.beside(todo.pop()!)]) if (g >= 0 && !his.has(g)) { his.add(g); todo.push(g); } } return n; }, whole = parts();
    const shut = (r: Row): void => { const { min, max, on } = shuts(bodyOf(r)); nav.close(min, max, `body ${rows.indexOf(r)}`, on); }, under = (f: number): boolean => { const p = nav.point(f); return rows.some((r) => { if (!r[7]) return beside(r, p, .3) < .75; const { min, max, on } = shuts(bodyOf(r)); return p.x > min.x && p.x < max.x && p.y > min.y && p.y < max.y && p.z > min.z && p.z < max.z && (on?.(p.x, p.y, p.z) ?? true); }); }, lost = (): number => { const now = reach(); let n = 0; for (const f of before) if (!now.has(f) && !under(f)) n++; return n + 500 * Math.max(0, parts() - whole); };
    for (const r of rows) shut(r); let cut = lost(); const away: Row[] = []; while (cut > 12) { let best = -1, least = cut; for (const [i, r] of rows.entries()) { if (away.includes(r)) continue; nav.open(`body ${i}`); const n = lost(); shut(r); if (n < least - 6) { least = n; best = i; } } if (best < 0) break; nav.open(`body ${best}`); away.push(rows[best]!); cut = least; }
    /* (several shut the way together: then one after the other, and each only if nothing is lost by it) */ if (cut > 200) { for (const i of rows.keys()) nav.open(`body ${i}`); away.length = 0; cut = 0; for (const [i, r] of rows.entries()) { shut(r); const n = lost(); if (n > cut + 4) { nav.open(`body ${i}`); away.push(r); } else cut = n; } }
    for (const i of rows.keys()) nav.open(`body ${i}`);
    const kept = rows.filter((r) => !away.includes(r)).map((r) => r.map((v, i) => (typeof v === 'number' ? +v.toFixed(i === 6 ? 1 : 2) : v)) as unknown as Row); for (const r of away) left.push({ row: r, name: '', why: 'shuts a way' });
    mkdirSync(BODIES, { recursive: true }); mkdirSync('.vite/bounds', { recursive: true }); writeFileSync(`${BODIES}/${card.id}.json`, `[${kept.map((r) => JSON.stringify(r)).join(',\n')}]\n`);
    writeFileSync(`.vite/bounds/${card.id}.bodies.txt`, `${card.id}: ${always.length} of ${first!.length} drawn pieces always there, ${floors.length} floors, ${keeps.length} places kept free, ${asked} ways kept as wide, ${kept.length} bodies, ${left.length} left, ${cut} floors cut off of ${before.size}\n${left.map((l) => `${l.why}  ${l.name}  ${(l.row.slice(0, 7) as number[]).map((v) => v.toFixed(1)).join(' ')}`).join('\n')}\n`); return;
  }
  if (env.WHOLE) {
    // every side of every solid thing by itself, wherever he may get to by hook, wing or umbrella: so much of it lies open, and nothing is drawn there. And the other way round
    const inBox = (p: Vec): boolean => areas.some(({ min, max }) => p.x > min.x && p.x < max.x && p.y > min.y && p.y < max.y + 12 && p.z > min.z && p.z < max.z), G2 = .7;
    const faces = (x: number, y: number, z: number, h: readonly [number, number, number], q: { x: number; y: number; z: number; w: number }): { p: Vec; n: THREE.Vector3; m2: number }[] => {
      const out: { p: Vec; n: THREE.Vector3; m2: number }[] = [], t = new THREE.Quaternion(q.x, q.y, q.z, q.w), v = new THREE.Vector3(), nums = (l: number): number => Math.max(1, Math.min(60, Math.round(2 * l / G2)));
      for (const [a, b, c] of [[0, 1, 2], [2, 1, 0], [1, 0, 2]] as const) for (const e of [-1, 1]) { const nb = nums(h[b]), nc = nums(h[c]), m2 = 4 * h[b] * h[c] / nb / nc; for (let i = 0; i < nb; i++) for (let k = 0; k < nc; k++) { const l = [0, 0, 0]; l[a] = e * h[a]; l[b] = -h[b] + (i + .5) * 2 * h[b] / nb; l[c] = -h[c] + (k + .5) * 2 * h[c] / nc; const n = new THREE.Vector3(); n.setComponent(a, e); n.applyQuaternion(t); v.set(l[0]!, l[1]!, l[2]!).applyQuaternion(t); out.push({ p: { x: x + v.x, y: y + v.y, z: z + v.z }, n, m2 }); } } return out;
    };
    const open = (P: Physics, p: Vec, n: THREE.Vector3): boolean => !P.holds(.12, { x: p.x + n.x * .4, y: p.y + n.y * .4, z: p.z + n.z * .4 }) && !P.cast(p.x + n.x * .4, p.y + n.y * .4, p.z + n.z * .4, n.x, n.y, n.z, .9);
    const NO = { x: 0, y: 0, z: 0, w: 1 }, unseen: { m2: number; of: number; from: string; b: Solid; p: Vec }[] = [], hollow: { m2: number; of: number; q: Piece; p: Vec }[] = [];
    for (const { from: f, b } of whose.values()) { if (b.hull || Math.max(b.hx, b.hy, b.hz) < .4) continue; let m2 = 0, of = 0, p: Vec | null = null; for (const q of faces(b.x, b.y, b.z, [b.hx, b.hy, b.hz], b.rot ?? NO)) { if (!inBox(q.p) || !open(W, q.p, q.n)) continue; of += q.m2; if (!D.holds(.5, q.p)) { m2 += q.m2; p ??= q.p; } } if (m2 > .8 && p) unseen.push({ m2, of, from: f, b, p }); }
    for (const q of pieces) { const [x, y, z, hx, hy, hz, deg] = q.row; if (hy < .6 || Math.max(hx, hz) < .5 || Math.max(hx, hy, hz) > 40 || !q.name.startsWith(card.id)) continue; const a = deg * Math.PI / 360; let m2 = 0, of = 0, p: Vec | null = null; for (const f of faces(x, y, z, [hx, hy, hz], { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) })) { if (Math.abs(f.n.y) > .5 || !inBox(f.p) || !D.holds(.2, f.p)) continue; of += f.m2; if (!W.holds(.5, f.p)) { m2 += f.m2; p ??= f.p; } } if (m2 > 1.5 && p) hollow.push({ m2, of, q, p }); }
    // (BAKE: what of the city shows him mostly nothing, and nobody walks on it, is taken out: undress.ts)
    if (env.BAKE) {
      /* (nor anybody else: any floor of the city's map that lies on it, if something is drawn there to stand on) */ const his = new Set(walked), tops = [...new Set([...walked, ...everyFloor(areas)])].filter((f) => his.has(f) || D.holds(.25, nav.point(f))).map((f) => nav.point(f)), out = unseen.filter(({ m2, of, from: f, b }) => f === 'city, hidden' && (m2 / of > .3 || m2 > 15) && !tops.some((p) => Math.abs(p.y - b.y - b.hy) < .15 && beside([b.x, b.y, b.z, b.hx, b.hy, b.hz, b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) * 180 / Math.PI : 0], { ...p, y: p.y - .8 }) < .1));
      mkdirSync(UNSEEN, { recursive: true }); writeFileSync(`${UNSEEN}/${card.id}.json`, `[${[...out.map(({ b }) => [b.x, b.y, b.z].map((v) => Math.round(v * 100) / 100))].map((r) => JSON.stringify(r)).join(',\n')}]\n`);
    }
    unseen.sort((a, b) => b.m2 - a.m2); hollow.sort((a, b) => b.m2 - a.m2); const sum = (l: readonly { m2: number }[]): number => Math.round(l.reduce((n, q) => n + q.m2, 0)); mkdirSync('.vite/bounds', { recursive: true });
    writeFileSync(`.vite/bounds/${card.id}.whole.txt`, `${card.id}: unseen ${unseen.length}, ${sum(unseen)} m2; hollow ${hollow.length}, ${sum(hollow)} m2\nunseen\n${unseen.map(({ m2, of, from: f, b, p }) => `  ${m2.toFixed(1)} of ${of.toFixed(1)} m2  ${f}  ${at3(b)} half ${f1(b.hx)} ${f1(b.hy)} ${f1(b.hz)}${b.rot ? ` turn ${Math.round(2 * Math.atan2(b.rot.y, b.rot.w) * 57.3)}` : ''}  at ${at3(p)}`).join('\n')}\nhollow\n${hollow.map(({ m2, of, q, p }) => `  ${m2.toFixed(1)} of ${of.toFixed(1)} m2  ${q.name}  ${(q.row.slice(0, 7) as number[]).map((v) => v.toFixed(1)).join(' ')}  at ${at3(p)}`).join('\n')}\n`); return;
  }
  const ghosts = new Map<string, { n: number; of: number; b: Solid; from: string; p: Vec; q: Vec }>(), seenAt = new Map<string, { name: string; n: number; p: Vec; q: Vec }>(), air = new Map<string, { n: number; p: Vec }>(), behind = new Map<string, { n: number; part: number; p: Vec; name: string }>(), key = (b: Solid): string => `${at3(b)} ${f1(b.hx)} ${f1(b.hy)} ${f1(b.hz)}`;
  for (const p of stands) {
    const fw = W.cast(p.x, p.y + .5, p.z, 0, -1, 0, 1), fd = D.cast(p.x, p.y + .5, p.z, 0, -1, 0, 1.1); if (fw && !fd) { const k = `${Math.round(p.x / 4)},${Math.round(p.y / 3)},${Math.round(p.z / 4)}`, a = air.get(k); if (a) a.n++; else air.set(k, { n: 1, p }); }
    let back = 0, all = 0, at = ''; for (let w = 0; w < 24; w++) for (const [h, up] of [[.6, 0], [1.5, 0], [1.5, .5]] as const) {
      const l = Math.hypot(1, up), hit = D.world.castRayAndGetNormal(new R.Ray({ x: p.x, y: p.y + h, z: p.z }, { x: Math.sin(w / 24 * 2 * Math.PI) / l, y: up / l, z: Math.cos(w / 24 * 2 * Math.PI) / l }), 25, true); if (!hit) continue; all++; const tris = sizes.has(hit.collider) ? (many.get(hit.collider) ?? many.set(hit.collider, hit.collider.indices()!.length / 3).get(hit.collider)!) : 0; if (tris && hit.featureId !== undefined && hit.featureId >= tris) { back++; at ||= shown.get(hit.collider) ?? ''; }
    }
    if (all > 8 && back / all > .22) { const k = `${Math.round(p.x / 5)},${Math.round(p.y / 3)},${Math.round(p.z / 5)}`, b = behind.get(k); if (b) { b.n++; if (back / all > b.part) { b.part = back / all; b.p = p; b.name = at; } } else behind.set(k, { n: 1, part: back / all, p, name: at }); }
    for (let w = 0; w < WAYS; w++) {
      const dx = Math.sin(w / WAYS * 2 * Math.PI), dz = Math.cos(w / WAYS * 2 * Math.PI), hits = HIGH.map((h) => ({ h, w: W.cast(p.x, p.y + h, p.z, dx, 0, dz, FAR), d: D.cast(p.x, p.y + h, p.z, dx, 0, dz, FAR + APART) })), to = (h: number, t: number): Vec => ({ x: p.x + dx * t, y: p.y + h, z: p.z + dz * t });
      for (const { h, w: a, d } of hits) { if (!a || a.t < .05) continue; const is = whose.get(a.collider); if (!is) continue; const k = key(is.b), g = ghosts.get(k) ?? { n: 0, of: 0, ...is, p, q: to(h, a.t) }; g.of++; if ((!d || d.t > a.t + APART) && !D.holds(BY, to(h, a.t))) { if (!g.n) { g.p = p; g.q = to(h, a.t); } g.n++; } ghosts.set(k, g); }
      const bare = hits.filter(({ h, w: a, d }) => d && d.t > .1 && (!a || a.t > d.t + APART) && !W.holds(BY, to(h, d.t))); if (bare.length < 2 || Math.max(...bare.map((b) => b.d!.t)) - Math.min(...bare.map((b) => b.d!.t)) > .6) continue;
      const q = to(bare[0]!.h, bare[0]!.d!.t), name = shown.get(bare[0]!.d!.collider) ?? '?', k = `${name} ${Math.round(q.x / 2)},${Math.round(q.y / 3)},${Math.round(q.z / 2)}`, was = seenAt.get(k); if (was) was.n++; else seenAt.set(k, { name, n: 1, p, q });
    }
  }
  const G = [...ghosts.values()].filter((g) => g.n >= 3 && g.n / g.of > .4).sort((a, b) => b.n - a.n), T = [...seenAt.values()].filter((t) => t.n >= 3).map((t) => ({ ...t, ...sizeAt(pieces, t.q) })).filter((t) => t.m2 > .5).sort((a, b) => b.m2 - a.m2), B = [...behind.values()].filter((b) => b.n > 1).sort((a, b) => b.n * b.part - a.n * a.part), A = [...air.values()].sort((a, b) => b.n - a.n);
  mkdirSync('.vite/bounds', { recursive: true }); const say = (list: readonly string[], n = +(env.ROWS ?? 60)): string => list.slice(0, n).map((l) => `  ${l}\n`).join('') + (list.length > n ? `  and ${list.length - n} more\n` : '');
  writeFileSync(`.vite/bounds/${card.id}${env.ROOFS ? '.roofs' : ''}.txt`, `${card.id}: ${stands.length} places he gets to on foot; with ${cards.map((c) => c.id).join(' ')}\nghosts ${G.length}\n${say(G.map(({ n, of, b, from: f, p, q }) => `${n} of ${of}  ${f}  ${at3(b)} half ${f1(b.hx)} ${f1(b.hy)} ${f1(b.hz)}${b.rot ? ` turn ${Math.round(2 * Math.atan2(b.rot.y, b.rot.w) * 57.3)}` : ''}  from ${at3(p)} hit ${at3(q)}`))}through ${T.length}\n${say(T.map((t) => `${t.m2.toFixed(1)} m2 (${t.is})  ${t.n}  ${t.name}  at ${at3(t.q)} from ${at3(t.p)}`))}behind ${B.length}\n${say(B.map((b) => `${b.n} x ${Math.round(b.part * 100)} %  ${at3(b.p)}  ${b.name}`))}air ${A.length}\n${say(A.map((a) => `${a.n}  ${at3(a.p)}`))}`);
  if (env.SAYS) {
    // Independently trace a report back to the real collision body or
    // source mesh. Most old city hulls have no id or seed. Keep those
    // fields absent rather than make up a link from a rounded position.
    const report = {
      city: now.city, card: card.id, neighbours: cards.map(c => c.id), samples: stands.length,
      roofs: !!env.ROOFS, completed: !!env.DONE, rays: { far: FAR, apart: APART, by: BY, high: HIGH, ways: WAYS },
      ghosts: G.map(({ b, from, n, of, p, q }) => {
        const { x, y, z, hx, hy, hz, rot, hull } = b;
        const item = b as Solid & { id?: string | number; seed?: number };
        return { from, family: b.room ? 'room' : from === 'city, hidden' ? 'hidden city' :
          from === 'city' ? 'city' : 'district', id: item.id, seed: item.seed, group: b.of, room: b.room,
          kind: kindOfPiece(b), piece: b.piece, nth: b.nth, paint: b.paint, original: b.was, body: { x, y, z, hx, hy, hz, rot, hull },
          turn: rot ? 2 * Math.atan2(rot.y, rot.w) * 180 / Math.PI : 0,
          n, of, floor: p, start: { ...p, y: q.y }, hit: q };
      }),
      through: T.map(({ name, n, p, q, source, row, m2 }) => ({
        mesh: name, n, floor: p, start: { ...p, y: q.y }, hit: q, m2, source, row,
      })),
      behind: B, air: A,
    };
    writeFileSync(`.vite/bounds/${card.id}${env.ROOFS ? '.roofs' : ''}.json`, JSON.stringify(report, null, 2) + '\n');
  }
  expect(stands.length).toBeGreaterThan(0);
}, 600_000);
test.skipIf(tried.length)('no district selected for the ray survey', () => { expect(only).toEqual([]); });
