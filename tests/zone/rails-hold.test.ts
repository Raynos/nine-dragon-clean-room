// No leap takes him over a railing at a drop, in any open district: every railing with more than 6 m behind it has its unseen edge, and at three in each district
// the real body runs and jumps, once and twice (at all of them when they are laid: rails.mjs). What holds him is an unseen edge over it: a district's own, or one out of src/zone/city/edges. If this fails:
//
//   node tools/zone/rails.mjs <id>    lays edges over every railing that has none, and tries them all; ship src/zone/city/edges/<city>/<id>.json
//
// Where a leap is meant, the card names the box (`leaps`). It needs the city's file, which is not in the repository (.vite/films, or CITY=<path>): without it nothing is
// tried. ONLY=<id>,<id> tries these cards alone, open or not; ALL=1 every piece; BARE=1 without the edges of the file; SAYS=1 counts.
// LIST=1 (node tools/zone/rails.mjs --bare) tries nothing, and lists where a floor ends over such a drop with no railing at all: there something one sees has to stand.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three/webgpu';
import { beforeAll, expect, test, vi } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { cellMid } from '../../src/core/space';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { CARDS, looksOf, type Box, type Card } from '../../src/zone/city/district';
import { edge, type Row } from '../../src/zone/city/edges';
import { shuts } from '../../src/zone/city/edge';
import { unpackLand, type Land } from '../../src/zone/city/land';
import { undress } from '../../src/zone/city/undress';
import { areasOf, bareIn, railsIn, type Bare, type Rail } from '../../tools/zone/find-rails';

vi.mock('../../src/look/pictures', () => ({ compressed: async () => new THREE.Texture(), pictureAt: async () => new THREE.Texture() }));
/** so many pieces of one district are leapt at in the everyday run, spread over all of it: with 24 the run took 189 s */
const LEAPS = 3;
/** Open, and their edges are not laid yet: said aloud, and not red. Whoever lays them takes the name out; a name too many does no harm */
const OWED: readonly string[] = [];
/** m round the district's box that stand as well */
const ROUND = 25, { env } = process, path = env.CITY ?? `.vite/films/${now.file.split('/').pop()!}`, EDGES = 'src/zone/city/edges', DIR = `${EDGES}/${now.city}`, only = env.ONLY?.split(',');
const rows: Record<string, readonly Row[]> = Object.fromEntries((existsSync(DIR) ? readdirSync(DIR) : []).map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as Row[]]));
const zipped = (file: string): ArrayBuffer => new Uint8Array(gunzipSync(readFileSync(file))).buffer;
/** (a district that opens after a mission is open for whoever has finished it) */
const isOpen = (c: Card): boolean => !!(c.open || c.after?.card.open), tried = CARDS.filter((c) => (only ? only.includes(c.id) : isOpen(c)));
let solids: Solid[] = [], land: Land, nav: TileNav; const own = new Map<string, Solid[]>();
beforeAll(() => {
  // (a look is loaded whole, as in the game, for what is solid in it. Its shapes come off the disk; what it paints and its pictures are nothing here)
  const web = globalThis.fetch, nothing: unknown = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator || k === 'then' ? undefined : nothing), apply: () => nothing, set: () => true });
  const canvas = (): unknown => ({ width: 4, height: 4, style: {}, getContext: () => nothing, addEventListener: () => {} });
  vi.stubGlobal('Image', class { width = 4; height = 4; onload?: () => void; set src(_: string) { queueMicrotask(() => this.onload?.()); } addEventListener(on: string, f: () => void): void { if (on === 'load') queueMicrotask(f); } async decode(): Promise<void> {} });
  vi.stubGlobal('addEventListener', () => {}); vi.stubGlobal('document', { createElement: canvas, createElementNS: canvas, addEventListener: () => {}, fonts: { load: async () => [], ready: Promise.resolve(), add: () => {} } });
  vi.stubGlobal('fetch', async (what: string | URL | Request, how?: RequestInit) => { const at = String(what instanceof Request ? what.url : what); return at.startsWith('/') ? new Response(readFileSync(`.${at.split('?')[0]!}`)) : web(what, how); });
  vi.spyOn(THREE.ImageLoader.prototype, 'load').mockImplementation((_, done) => { const c = canvas() as HTMLImageElement; done?.(c); return c; });
  if (!existsSync(path)) return;
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file); solids = builtCity(file, places as never).geo.solids as Solid[];
  land = unpackLand(zipped(`src/zone/city/land/${now.city}.land`)); const ways = new Ways(zipped(`src/zone/city/ways/${now.city}.ways`)); nav = new TileNav(); for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
}, 240_000);

/** what a district has set into the city */
async function solidsOf({ id }: Card): Promise<Solid[]> {
  const had = own.get(id); if (had) return had; const { at = { x: 0, y: 0, z: 0 }, ground } = await looksOf(id, { phone: false, done: () => true });
  const all = (ground?.solids ?? []).map((b): Solid => ({ ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z })); own.set(id, all); return all;
}
const near = (b: Solid, areas: readonly Box[]): boolean => { const e = Math.hypot(b.hx, b.hy, b.hz) + ROUND; return areas.some(({ min, max }) => b.x + e > min.x && b.x - e < max.x && b.y + e > min.y && b.y - e < max.y && b.z + e > min.z && b.z - e < max.z); };
const meet = (a: Box, b: Box): boolean => (['x', 'y', 'z'] as const).every((k) => a.min[k] - ROUND < b.max[k] && b.min[k] < a.max[k] + ROUND);
/** the city round a district, with all that this one and its open neighbours have set there */
async function placeOf(card: Card): Promise<{ place: Place; all: Solid[] }> {
  const areas = areasOf(card), s = M.cellSize / 2, all = solids.filter((b) => near(b, areas));
  for (const c of CARDS) if (c === card || (isOpen(c) && areas.some((a) => areasOf(c).some((b) => meet(a, b))))) all.push(...(await solidsOf(c)).filter((b) => near(b, areas)));
  const place = new Place(await Physics.create(), { solids: all, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } });
  for (const [id, tris] of land) { const { x, y, z } = cellMid(id); if (areas.some((a) => meet(a, { min: { x: x - s, y: y - s, z: z - s }, max: { x: x + s, y: y + s, z: z + s } }))) place.phys.addStatic([], tris); }
  place.phys.step(); place.phys.refreshQueries(); return { place, all };
}
/** how far below that floor he gets, running at the railing and jumping once or twice */
function falls(place: Place, r: Rail, twice: boolean): number {
  const at = { x: r.x - r.out[0] * r.run, y: r.foot + .4, z: r.z - r.out[1] * r.run }, d = place.phys.cast(at.x, at.y + .6, at.z, 0, -1, 0, 3)?.t ?? 1; at.y += .65 - d;
  const h = new Climber(place, at, 0), pad = new CodePad(), look = { yaw: Math.atan2(r.out[0], r.out[1]) + Math.PI, pitch: 0 };
  for (let t = 0, n = 0; t < 2.4; t += M.tick, n++) {
    pad.now += M.tick; if (n > 10) pad.world(r.out[0], r.out[1], look); if (n % 60 === 16 || (twice && n % 60 === 34)) pad.press('jump'); else if (n % 5 === 0) pad.release('jump');
    h.tick(pad, look); place.phys.step(); if (h.pos.y < r.foot - 5) break;
  }
  return r.foot - h.pos.y;
}
test('every file of edges is one district\'s own', () => {
  // (one file for all was written by two builders from two copies, and 116 edges were gone. An old tool still writes it: run it again from newest main)
  expect(Object.keys(rows).filter((id) => !CARDS.some((c) => c.id === id))).toEqual([]);
});
test('there are open districts', () => { expect(tried.length).toBeGreaterThan(only ? 0 : 5); });
// (once it was taken from 256 m away, and no rock stood where he leapt. A triangle belongs to its middle's cell, and may stick out of it by 28 m)
test.skipIf(!existsSync(path))('the land lies in the cells it is named after', () => {
  const s = M.cellSize, wrong = [...land].filter(([id, { verts }]) => { const { x, y, z } = cellMid(id), mid = [x, y, z]; for (let i = 0; i < verts.length; i++) if (Math.abs(verts[i]! - mid[i % 3]!) > s) return true; return false; }); expect(wrong.map(([id]) => id)).toEqual([]);
});
for (const card of tried) test.skipIf(!existsSync(path) || !!env.LIST)(`${card.id}: a leap at a railing does not take him over it`, async () => {
  // (the railings are found before the file's edges stand: which of them need one is then its own question)
  const { place, all } = await placeOf(card), rails = railsIn(card, all, place, nav); if (env.BAKE) rows[card.id] = rails.filter((r) => !r.held).map((r) => r.edge);
  const laid = Object.values(rows).flat().map(edge).filter((b) => near(b, areasOf(card)));
  // (all of them, not only those that he leaps at)
  const bare = railsIn(card, [...all, ...laid], place, nav).filter((r) => !r.held);
  if (bare.length && OWED.includes(card.id) && !env.ALL) { console.warn(`OWED ${card.id}: ${bare.length} railings over a drop have no edge yet`); return; }
  if (!env.BARE) expect(bare.map((r) => [r.x, r.foot, r.z].map((v) => v.toFixed(1)).join(', ')), `railings over a drop without an edge: node tools/zone/rails.mjs ${card.id}`).toEqual([]);
  if (!env.BARE) { place.phys.addStatic(laid); place.phys.step(); place.phys.refreshQueries(); }
  const n = Math.min(LEAPS, rails.length), at = env.ALL ? rails : Array.from({ length: n }, (_, i) => rails[Math.floor(i * rails.length / n)]!);
  const over = at.flatMap((r) => [false, true].filter((twice) => falls(place, r, twice) > 3).slice(0, 1).map((twice) => `${r.x.toFixed(1)}, ${r.foot.toFixed(1)}, ${r.z.toFixed(1)}, towards ${r.out.map((q) => q.toFixed(1)).join(' ')}${twice ? ', with two leaps' : ''}`));
  if (env.SAYS) console.log(`RAILS ${card.id}: ${rails.length} pieces, ${rails.filter((r) => r.held).length} with an edge of the district's own, ${at.length} tried, ${over.length} let him over`);
  expect(over).toEqual([]);
}, 240_000);
test.skipIf(!env.BAKE)('the edges are written', () => {
  mkdirSync(DIR, { recursive: true });
  for (const { id } of tried) if (rows[id]) writeFileSync(`${DIR}/${id}.json`, `${JSON.stringify(rows[id])}\n`);
});
/** he walks at it, without a jump: is he 3 m lower after 1.5 s? */
function walksOff(place: Place, { p, out: [ox, oz] }: Bare): boolean {
  const h = new Climber(place, { x: p.x, y: p.y + .05, z: p.z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(ox, oz) + Math.PI, pitch: 0 };
  for (let t = 0; t < 1.5; t += M.tick) { pad.now += M.tick; pad.world(ox, oz, look); h.tick(pad, look); place.phys.step(); if (h.pos.y < p.y - 3) return true; } return false;
}
for (const card of tried) test.skipIf(!existsSync(path) || !env.LIST)(`${card.id}: where a floor ends over a drop and nothing stands there`, async () => {
  const { place, all } = await placeOf(card), by = `list ${card.id}`; for (const b of await solidsOf(card)) { if (b.edge) continue; const { min, max } = shuts(b); if (max.y > min.y) nav.close(min, max, by); }
  const left = new Set(bareIn(card, all, place, nav, Object.values(card.spots).map((q) => q.at)).filter((b) => walksOff(place, b))); nav.open(by);
  // (side by side, and facing the same way, they are one)
  const runs: Bare[][] = []; for (const first of left) { left.delete(first); const run = [first]; for (const r of run) for (const q of left) if (q.out[0] === r.out[0] && q.out[1] === r.out[1] && Math.hypot(q.p.x - r.p.x, q.p.z - r.p.z) < 1.2 && Math.abs(q.p.y - r.p.y) < .7) { left.delete(q); run.push(q); } runs.push(run); }
  const from = (r: Bare): string => `${r.p.x.toFixed(1)}, ${r.p.y.toFixed(1)}, ${r.p.z.toFixed(1)}`, far = (r: readonly Bare[]): number => Math.hypot(r.at(-1)!.p.x - r[0]!.p.x, r.at(-1)!.p.z - r[0]!.p.z) + .5;
  for (const run of runs) { const [ox] = run[0]!.out; run.sort((a, b) => (ox ? a.p.z - b.p.z : a.p.x - b.p.x)); }
  for (const r of runs.sort((a, b) => far(b) - far(a))) { const [ox, oz] = r[0]!.out, drop = Math.min(...r.map((q) => q.drop)); console.log(`BARE ${card.id}: ${far(r).toFixed(1)} m from ${from(r[0]!)} to ${from(r.at(-1)!)}, the drop towards ${ox ? (ox > 0 ? '+x' : '-x') : oz > 0 ? '+z' : '-z'}, ${drop < 250 ? `${drop.toFixed(0)} m` : 'more than 25 m'}`); }
}, 240_000);
