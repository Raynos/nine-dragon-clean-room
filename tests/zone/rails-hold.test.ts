// No leap takes him over a railing at a drop, in any open district: the real body runs at every third piece of railing with more than 6 m behind it and
// jumps, once and twice. What holds him is an unseen edge over it: a district's own, or one out of src/zone/city/edges. If this fails:
//
//   node tools/zone/rails.mjs         lays edges over every railing that has none, and tries them all; ship src/zone/city/edges/<city>.json
//
// Where a leap is meant, the card names the box (`leaps`). It needs the city's file, which is not in the repository (.vite/films, or CITY=<path>): without it nothing is
// tried. ONLY=<id>,<id> tries these cards alone, open or not; ALL=1 every piece; BARE=1 without the edges of the file; SAYS=1 counts.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three/webgpu';
import { beforeAll, expect, test, vi } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { CARDS, looksOf, type Box, type Card } from '../../src/zone/city/district';
import { edge, type Row, type Rows } from '../../src/zone/city/edges';
import { unpackLand, type Land } from '../../src/zone/city/land';
import { undress } from '../../src/zone/city/undress';
import { railsIn, type Rail } from '../../tools/zone/find-rails';

vi.mock('../../src/look/pictures', () => ({ compressed: async () => new THREE.Texture(), pictureAt: async () => new THREE.Texture() }));
/** m round the district's box that stand as well */
const ROUND = 25, { env } = process, path = env.CITY ?? `.vite/films/${now.file.split('/').pop()!}`, FILE = `src/zone/city/edges/${now.city}.json`, only = env.ONLY?.split(',');
const rows: Record<string, readonly Row[]> = existsSync(FILE) ? { ...JSON.parse(readFileSync(FILE, 'utf8')) as Rows } : {};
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
}, 60_000);

/** what a district has set into the city */
async function solidsOf({ id }: Card): Promise<Solid[]> {
  const had = own.get(id); if (had) return had; const { at = { x: 0, y: 0, z: 0 }, ground } = await looksOf(id, { phone: false, done: () => true });
  const all = (ground?.solids ?? []).map((b): Solid => ({ ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z })); own.set(id, all); return all;
}
const near = (b: Solid, { min, max }: Box): boolean => { const e = Math.hypot(b.hx, b.hy, b.hz) + ROUND; return b.x + e > min.x && b.x - e < max.x && b.y + e > min.y && b.y - e < max.y && b.z + e > min.z && b.z - e < max.z; };
const meet = (a: Box, b: Box): boolean => (['x', 'y', 'z'] as const).every((k) => a.min[k] - ROUND < b.max[k] && b.min[k] < a.max[k] + ROUND);
/** the city round a district, with all that this one and its open neighbours have set there */
async function placeOf(card: Card): Promise<{ place: Place; all: Solid[] }> {
  const { min, max } = card.box, s = M.cellSize, R = ROUND, all = solids.filter((b) => near(b, card.box));
  for (const c of CARDS) if (c === card || (isOpen(c) && meet(card.box, c.box))) all.push(...(await solidsOf(c)).filter((b) => near(b, card.box)));
  const place = new Place(await Physics.create(), { solids: all, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } });
  for (const [id, tris] of land) { const [i, j, k] = id.split(',').map(Number) as [number, number, number]; if ((i + 1) * s > min.x - R && i * s < max.x + R && (j + 1) * s > min.y - R && j * s < max.y + R && (k + 1) * s > min.z - R && k * s < max.z + R) place.phys.addStatic([], tris); }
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
test('there are open districts', () => { expect(tried.length).toBeGreaterThan(only ? 0 : 5); });
for (const card of tried) test.skipIf(!existsSync(path))(`${card.id}: a leap at a railing does not take him over it`, async () => {
  // (the railings are found before the file's edges stand: which of them need one is then its own question)
  const { place, all } = await placeOf(card), rails = railsIn(card, all, place, nav); if (env.BAKE) rows[card.id] = rails.filter((r) => !r.held).map((r) => r.edge);
  if (!env.BARE) { place.phys.addStatic(Object.values(rows).flat().map(edge).filter((b) => near(b, card.box))); place.phys.step(); place.phys.refreshQueries(); }
  const at = env.ALL ? rails : rails.filter((_, i) => i % 3 === 0);
  const over = at.flatMap((r) => [false, true].filter((twice) => falls(place, r, twice) > 3).slice(0, 1).map((twice) => `${r.x.toFixed(1)}, ${r.foot.toFixed(1)}, ${r.z.toFixed(1)}, towards ${r.out.map((q) => q.toFixed(1)).join(' ')}${twice ? ', with two leaps' : ''}`));
  if (env.SAYS) console.log(`RAILS ${card.id}: ${rails.length} pieces, ${rails.filter((r) => r.held).length} with an edge of the district's own, ${at.length} tried, ${over.length} let him over`);
  expect(over).toEqual([]);
}, 60_000);
test.skipIf(!env.BAKE)('the edges are written', () => {
  const ids = Object.keys(rows).filter((id) => CARDS.some((c) => c.id === id)).sort();
  writeFileSync(FILE, `{\n${ids.map((id) => `"${id}":${JSON.stringify(rows[id])}`).join(',\n')}\n}\n`);
});
