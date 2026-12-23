// No leap takes him over a railing at a drop, in any open district: every railing with more than 6 m behind it has its unseen edge, and at three in each district
// the real body runs and jumps, once and twice (at all of them when they are laid: rails.mjs). What holds him is an unseen edge over it: a district's own, or one out of src/zone/city/edges. If this fails:
//
//   node tools/zone/rails.mjs <id>    lays edges over every railing that has none, and tries them all; ship src/zone/city/edges/<city>/<id>.json
//
// Where a leap is meant, the card names the box (`leaps`). It needs the city's file, which is not in the repository (.vite/films, or CITY=<path>): without it nothing is
// tried. ONLY=<id>,<id> tries these cards alone, open or not; ALL=1 every piece; BARE=1 without the edges of the file; SAYS=1 counts.
// LIST=1 (node tools/zone/rails.mjs --bare) tries nothing, and lists where a floor ends over such a drop with no railing at all: there something one sees has to stand.
import { createHash } from 'node:crypto';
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
import { CARDS, laters, looksOf, spread, type Box, type Card } from '../../src/zone/city/district';
import { edge, type Row } from '../../src/zone/city/edges';
import { shuts } from '../../src/zone/city/edge';
import { unpackLand, type Land } from '../../src/zone/city/land';
import { undress } from '../../src/zone/city/undress';
import { dropsIn, type Drop } from '../../tools/zone/find-drops';
import { drawnFloors, floorsIn, spotsOf, type Hole } from '../../tools/zone/find-floors';
import { areasOf, bareIn, railsIn, type Bare, type Rail } from '../../tools/zone/find-rails';

vi.mock('../../src/look/pictures', () => ({ compressed: async () => new THREE.Texture(), pictureAt: async () => new THREE.Texture() }));
/** so many pieces of one district are leapt at in the everyday run, spread over all of it: with 24 the run took 189 s */
const LEAPS = 3;
/** Known, being mended: how many railings of an open district have no edge yet, and whose it is. A number may only go down; whoever lays the last edge takes the line out */
const OWED: Readonly<Record<string, readonly [railings: number, whose: string]>> = { 'engine-row': [4, 'D23, new since 23 December, 06:10'], 'four-towers': [16, 'D19, new since 23 December, 06:10'], 'temple-street': [12, 'D9'] };
/** Known, being mended (23 December 2026): how many drawn floors of an open district hold nobody, and whose it is. A number may only go down: one place more than it says is red, and
 *  whoever mends the last one takes the line out. The places: node tools/zone/rails.mjs --floors <id> */
const HOLLOW: Readonly<Record<string, readonly [places: number, whose: string]>> = { 'black-streets': [7, 'D12, new since 23 December, 06:10'], 'drowned-market': [8, 'D5'], 'hanging-village': [4, 'D16'], 'red-door': [3, 'D4'] };
/** m round the district's box that stand as well */
const ROUND = 25, { env } = process, path = env.CITY ?? `.vite/films/${now.file.split('/').pop()!}`, EDGES = 'src/zone/city/edges', DIR = `${EDGES}/${now.city}`, only = env.ONLY?.split(',');
const rows: Record<string, readonly Row[]> = Object.fromEntries((existsSync(DIR) ? readdirSync(DIR) : []).map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as Row[]]));
const zipped = (file: string): ArrayBuffer => new Uint8Array(gunzipSync(readFileSync(file))).buffer;
/** (a district that opens after a mission is open for whoever has finished it) */
const isOpen = (c: Card): boolean => !!(c.open || laters(c).some((l) => l.card.open)), tried = CARDS.filter((c) => (only ? only.includes(c.id) : isOpen(c)));
const meet = (a: Box, b: Box): boolean => (['x', 'y', 'z'] as const).every((k) => a.min[k] - ROUND < b.max[k] && b.min[k] < a.max[k] + ROUND);
const round = (card: Card): Card[] => CARDS.filter((c) => c === card || (isOpen(c) && areasOf(card).some((a) => areasOf(c).some((b) => meet(a, b)))));
/** Here a district is tried again only when its own files, its edges, or those of an open neighbour have changed since it last passed on this machine: to load them all takes two minutes. On the server all are, every time */
const KEPT = '.vite/rails-passed.json', asked = !!(env.ALL || env.BAKE || env.BARE || env.LIST || env.FLOORS || env.DROPS || only), always = asked || !!env.CI, kept: Record<string, string> = !always && existsSync(KEPT) ? JSON.parse(readFileSync(KEPT, 'utf8')) as Record<string, string> : {};
const filesIn = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir, { recursive: true }) as string[] : []).filter((f) => /\.(ts|json)$/.test(f)).sort().map((f) => `${dir}/${f}`), text = new Map<string, string>(), printOf = (files: readonly string[]): string => { const h = createHash('sha256'); for (const f of files) { let t = text.get(f); if (t === undefined) text.set(f, t = existsSync(f) ? readFileSync(f, 'utf8') : ''); h.update(f).update(t); } return h.digest('hex').slice(0, 16); };
const prints = new Map(tried.map((c) => [c.id, printOf(['pages/city/now.json', 'tests/zone/rails-hold.test.ts', 'tools/zone/find-rails.ts', 'tools/zone/find-floors.ts', 'src/zone/city/edges.ts', 'src/core/physics.ts', ...round(c).flatMap(({ id }) => [...filesIn(`src/districts/${id}`), `${DIR}/${id}.json`])])])), due = (c: Card): boolean => always || kept[c.id] !== prints.get(c.id);
const passes = (c: Card): void => { if (always) return; const now = existsSync(KEPT) ? JSON.parse(readFileSync(KEPT, 'utf8')) as Record<string, string> : {}; mkdirSync('.vite', { recursive: true }); writeFileSync(KEPT, JSON.stringify({ ...now, [c.id]: prints.get(c.id) }, null, 1)); };
let solids: Solid[] = [], land: Land, nav: TileNav; const own = new Map<string, Solid[]>(), softs = new Map<string, Box[]>(), drawn = new Map<string, Float32Array>();
beforeAll(() => {
  // (a look is loaded whole, as in the game, for what is solid in it. Its shapes come off the disk; what it paints and its pictures are nothing here)
  const web = globalThis.fetch, nothing: unknown = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator || k === 'then' ? undefined : nothing), apply: () => nothing, set: () => true });
  const canvas = (): unknown => ({ width: 4, height: 4, style: {}, getContext: () => nothing, addEventListener: () => {} });
  vi.stubGlobal('Image', class { width = 4; height = 4; onload?: () => void; set src(_: string) { queueMicrotask(() => this.onload?.()); } addEventListener(on: string, f: () => void): void { if (on === 'load') queueMicrotask(f); } async decode(): Promise<void> {} });
  vi.stubGlobal('addEventListener', () => {}); vi.stubGlobal('document', { createElement: canvas, createElementNS: canvas, addEventListener: () => {}, fonts: { load: async () => [], ready: Promise.resolve(), add: () => {} } });
  vi.stubGlobal('fetch', async (what: string | URL | Request, how?: RequestInit) => { const at = String(what instanceof Request ? what.url : what); return at.startsWith('/') ? new Response(readFileSync(`.${at.split('?')[0]!}`)) : web(what, how); });
  vi.spyOn(THREE.ImageLoader.prototype, 'load').mockImplementation((_, done) => { const c = canvas() as HTMLImageElement; done?.(c); return c; });
  if (!existsSync(path) || !tried.some(due)) return;
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file); solids = builtCity(file, places as never).geo.solids as Solid[];
  land = unpackLand(zipped(`src/zone/city/land/${now.city}.land`)); const ways = new Ways(zipped(`src/zone/city/ways/${now.city}.ways`)); nav = new TileNav(); for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
}, 240_000);

/** what a district has set into the city */
async function solidsOf({ id }: Card): Promise<Solid[]> {
  const had = own.get(id); if (had) return had; const looks = await looksOf(id, { phone: false, done: () => true }), { at = { x: 0, y: 0, z: 0 }, ground } = looks; if (!env.DROPS && tried.some((c) => c.id === id && due(c))) drawn.set(id, drawnFloors(looks));
  softs.set(id, (ground?.softs ?? []).map((b) => { const { hx, hy, hz } = spread(b); return { min: { x: b.x + at.x - hx, y: b.y + at.y - hy, z: b.z + at.z - hz }, max: { x: b.x + at.x + hx, y: b.y + at.y + hy, z: b.z + at.z + hz } }; }));
  const all = (ground?.solids ?? []).map((b): Solid => ({ ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z })); own.set(id, all); return all;
}
const near = (b: Solid, areas: readonly Box[]): boolean => { const e = Math.hypot(b.hx, b.hy, b.hz) + ROUND; return areas.some(({ min, max }) => b.x + e > min.x && b.x - e < max.x && b.y + e > min.y && b.y - e < max.y && b.z + e > min.z && b.z - e < max.z); };
/** the city round a district, with all that this one and its open neighbours have set there */
async function placeOf(card: Card): Promise<{ place: Place; all: Solid[] }> {
  const areas = areasOf(card), s = M.cellSize / 2, all = solids.filter((b) => near(b, areas));
  for (const c of round(card)) all.push(...(await solidsOf(c)).filter((b) => near(b, areas)));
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
test.skipIf(!existsSync(path) || !tried.some(due))('the land lies in the cells it is named after', () => {
  const s = M.cellSize, wrong = [...land].filter(([id, { verts }]) => { const { x, y, z } = cellMid(id), mid = [x, y, z]; for (let i = 0; i < verts.length; i++) if (Math.abs(verts[i]! - mid[i % 3]!) > s) return true; return false; }); expect(wrong.map(([id]) => id)).toEqual([]);
});
/** parapets, stone rails and planters by a drop, which a railing's own test leaves out: all are leapt at, as things are with every edge laid */
function thickOf(card: Card, place: Place, all: readonly Solid[]): void {
  const laid = Object.values(rows).flat().map(edge).filter((b) => near(b, areasOf(card))), thin = railsIn(card, all, place, nav), those = railsIn(card, [...all, ...laid], place, nav, true); place.phys.addStatic(laid); place.phys.step(); place.phys.refreshQueries();
  const over = those.filter((r) => [false, true].some((twice) => falls(place, r, twice) > 3)); console.log(`THICK ${card.id}: railings tried ${thin.length}, left out ${those.length}, ${over.length} of them let him over`);
  const runs = new Map<string, Rail[]>(); for (const r of over) { const k = [Math.round(r.foot * 2), ...r.out.map((q) => q.toFixed(1)), Math.round((r.x * r.out[0] + r.z * r.out[1]) * 2)].join(); runs.set(k, [...runs.get(k) ?? [], r]); }
  for (const run of [...runs.values()].sort((a, b) => b.length - a.length)) { const [a, b] = [run[0]!, run.at(-1)!], p = (r: Rail): string => `${r.x.toFixed(1)}, ${r.foot.toFixed(1)}, ${r.z.toFixed(1)}`; console.log(`OVER ${card.id}: ${run.length} pieces from ${p(a)} to ${p(b)}, ${(a.thick * 100).toFixed(0)} cm thick, the drop towards ${a.out.map((q) => q.toFixed(1)).join(' ')}`); }
}
/** He runs at the edge and leaps just before it: at a walk and once, or at a run and twice. How far below that floor he comes, how far he got at all (whoever does not
 *  move has tried nothing), and whether a net or an awning took him */
function leapsAt(place: Place, { p, out: [ox, oz], run }: Drop, hard: boolean, nets: readonly Box[]): { fell: number; moved: number; net: boolean } {
  const h = new Climber(place, { x: p.x - ox * run, y: p.y + .1, z: p.z - oz * run }, 0), pad = new CodePad(), look = { yaw: Math.atan2(ox, oz) + Math.PI, pitch: 0 }, from = { ...h.pos }; let stood = p.y, fell = 0, moved = 0, leapt = 0, net = false; const trace: string[] = [];
  for (let t = 0, n = 0; t < 3.2; t += M.tick, n++) {
    pad.now += M.tick; if (n > 4) pad.world(ox, oz, look); if (hard && n === 5) pad.press('dodge');
    const left = (p.x - h.pos.x) * ox + (p.z - h.pos.z) * oz; if (!leapt && n > 6 && (left < .15 || t > .8)) { pad.press('jump'); leapt = n; } else if (leapt && n === leapt + 4) pad.release('jump'); else if (hard && leapt && n === leapt + 18) pad.press('jump'); else if (hard && leapt && n === leapt + 22) pad.release('jump');
    h.tick(pad, look); place.phys.step(); const { x, y, z } = h.pos; if (h.heldFast) stood = y; else fell = Math.max(fell, stood - y); if (env.TRACE && n % 6 === 0) trace.push(`${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}${h.grounded ? 'g' : ''}`); moved = Math.max(moved, Math.hypot(x - from.x, z - from.z)); net ||= nets.some(({ min, max }) => x > min.x && x < max.x && z > min.z && z < max.z && y > min.y - .5 && y < max.y + .6);
    if (net || fell > 9 || (leapt && n > leapt + 70 && h.grounded)) break;
  }
  if (env.TRACE && fell > 6 && !net) console.log(`TRACE ${hard ? 'hard' : 'soft'} from ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} towards ${ox},${oz} run ${run}: ${trace.join(' ')}`);
  return { fell, moved, net };
}
/** every edge with a drop in the districts asked for: a table, and each place where he comes down more than 6 m below */
for (const card of tried) test.skipIf(!existsSync(path) || !env.DROPS)(`${card.id}: leaps at every edge of a floor`, async () => {
  const { place, all } = await placeOf(card), laid = Object.values(rows).flat().map(edge).filter((b) => near(b, areasOf(card))); place.phys.addStatic(laid); place.phys.step(); place.phys.refreshQueries();
  const by = `drops ${card.id}`; for (const b of await solidsOf(card)) { if (b.edge) continue; const { min, max } = shuts(b); if (max.y > min.y) nav.close(min, max, by); }
  const { all: edges, edges: many, skipped } = dropsIn(card, place, nav, spotsOf(card)), nets = [...softs.values()].flat(), over: (Drop & { fell: number })[] = [], stuck: Drop[] = []; nav.open(by); let some = 0, caught = 0; const t0 = Date.now();
  for (const d of edges) { let fell = 0, moved = 0; for (const hard of [false, true]) { const r = leapsAt(place, d, hard, nets); if (r.net) caught++; else fell = Math.max(fell, r.fell); moved = Math.max(moved, r.moved); if (fell > 6) break; } if (fell > 6) over.push({ ...d, fell }); else if (moved < .5) stuck.push(d); else if (fell > 2) some++; }
  console.log(`DROPS ${card.id} | edges ${many} | leapt at ${edges.length} | over ${over.length} | comes down 2 to 6 m ${some} | did not move ${stuck.length} | in a net ${caught} | not tried: house wall ${skipped.wall}, less than 2 m down ${skipped.shallow}, meant ${skipped.meant} | ${all.length} solids, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const tell = (word: string, list: readonly (Drop & { fell?: number })[]): void => {
    const left = new Set(list), runs: (Drop & { fell?: number })[][] = []; for (const first of left) { left.delete(first); const run = [first]; for (const r of run) for (const q of left) if (q.out[0] === r.out[0] && q.out[1] === r.out[1] && q.what === r.what && Math.hypot(q.p.x - r.p.x, q.p.z - r.p.z) < 3.5 && Math.abs(q.p.y - r.p.y) < 1.5) { left.delete(q); run.push(q); } runs.push(run); }
    for (const run of runs.sort((a, b) => b.length - a.length)) { const [ox, oz] = run[0]!.out, k = ox ? 'z' : 'x', o = [...run].sort((a, b) => a.p[k] - b.p[k]), w = ({ p }: Drop): string => `${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`; console.log(`${word} ${card.id} | ${run.length} | ${w(o[0]!)}${run.length > 1 ? ` to ${w(o.at(-1)!)}` : ''} | towards ${ox ? (ox > 0 ? '+x' : '-x') : oz > 0 ? '+z' : '-z'} | ${run[0]!.what}${run[0]!.fell ? ` | ${Math.min(262, Math.max(...run.map((q) => q.deep))).toFixed(0)} m deep` : ''}`); }
  }; tell('WENT', over); tell('STILL', stuck);
}, 900_000);
/** (asked for by name and not a district tried: that ended green, and proved nothing) */
test.skipIf(existsSync(path) || !asked)('the city is here to be tried', () => { expect(existsSync(path), `no file of the city at ${path}: CITY=<the .city.gz> or its place after the ids`).toBe(true); });
/** he is put down there: is he half a metre lower after a second? */
function sinks(place: Place, { x, y, z }: Hole['at']): boolean { const h = new Climber(place, { x, y: y + .05, z }, 0), pad = new CodePad(), look = { yaw: 0, pitch: 0 }; for (let t = 0; t < 1; t += M.tick) { pad.now += M.tick; h.tick(pad, look); place.phys.step(); if (h.pos.y < y - .5) return true; } return false; }
/** the holes in what it draws as a floor, each in words */
function floorsOf(card: Card, place: Place): string[] {
  const points = drawn.get(card.id) ?? new Float32Array(), { level, away, holes } = floorsIn(points, place, nav, spotsOf(card), areasOf(card)), told = holes.filter((h) => sinks(place, h.at)).map(({ size, at, wide, deep }) => `${size.toFixed(1)} m2 round ${at.x.toFixed(1)}, ${at.y.toFixed(2)}, ${at.z.toFixed(1)}, ${wide.toFixed(1)} by ${deep.toFixed(1)} m`);
  if (env.SAYS || env.FLOORS) { console.log(`FLOORS ${card.id}: ${level ? told.length || 'none' : 'NOT JUDGED, nothing it draws lies level with a floor he walks on'} (${points.length / 3} points drawn, ${level} by a floor${away ? `, ${away.toFixed(1)} m2 more where he does not get to on foot` : ''})`); for (const t of told) console.log(`HOLE ${card.id}: ${t}`); } return told;
}
for (const card of tried) test.skipIf(!existsSync(path) || !!env.LIST || !!env.DROPS || !due(card))(`${card.id}: a leap at a railing does not take him over it, and there is a floor where one is drawn`, async () => {
  // (the railings are found before the file's edges stand: which of them need one is then its own question)
  const { place, all } = await placeOf(card), floors = env.BAKE || env.BARE ? null : floorsOf(card, place); if (env.FLOORS) { thickOf(card, place, all); return; } const rails = railsIn(card, all, place, nav); if (env.BAKE) rows[card.id] = rails.filter((r) => !r.held).map((r) => r.edge);
  const laid = Object.values(rows).flat().map(edge).filter((b) => near(b, areasOf(card)));
  // (all of them, not only those that he leaps at)
  const bare = railsIn(card, [...all, ...laid], place, nav).filter((r) => !r.held);
  const [owed, by] = env.ALL ? [0, ''] : OWED[card.id] ?? [0, '']; if (owed) console.warn(bare.length ? `KNOWN ${card.id} (${by}): ${bare.length} of ${owed} railings over a drop still have no edge: node tools/zone/rails.mjs ${card.id}` : `MENDED ${card.id}: take its line out of OWED`);
  if (!env.BARE && bare.length > owed) expect(bare.map((r) => [r.x, r.foot, r.z].map((v) => v.toFixed(1)).join(', ')), `railings over a drop without an edge: node tools/zone/rails.mjs ${card.id}`).toEqual([]);
  if (!env.BARE) { place.phys.addStatic(laid); place.phys.step(); place.phys.refreshQueries(); }
  // (not where the edge is known to be missing: there he goes over)
  const sure = rails.filter((q) => !bare.some((b) => b.x === q.x && b.z === q.z && b.foot === q.foot)), n = Math.min(LEAPS, sure.length), at = env.ALL ? rails : Array.from({ length: n }, (_, i) => sure[Math.floor(i * sure.length / n)]!);
  const over = at.flatMap((r) => [false, true].filter((twice) => falls(place, r, twice) > 3).slice(0, 1).map((twice) => `${r.x.toFixed(1)}, ${r.foot.toFixed(1)}, ${r.z.toFixed(1)}, towards ${r.out.map((q) => q.toFixed(1)).join(' ')}${twice ? ', with two leaps' : ''}`));
  // (said on every run: a count of nothing over is worth no more than what was tried)
  const wide = env.BAKE || env.BARE ? [] : railsIn(card, [...all, ...laid], place, nav, true); if (wide.length) console.warn(`LEFT OUT ${card.id}: tried ${at.length} of ${rails.length}, left out ${wide.length} for their thickness: node tools/zone/rails.mjs --floors ${card.id}`);
  if (env.SAYS) console.log(`RAILS ${card.id}: ${rails.length} pieces, ${rails.filter((r) => r.held).length} with an edge of the district's own, ${at.length} tried, ${over.length} let him over`);
  expect(over).toEqual([]); const [most, whose] = HOLLOW[card.id] ?? [0, ''];
  if (floors && most) console.warn(floors.length ? `KNOWN ${card.id} (${whose}): ${floors.length} of ${most} floors are still drawn and hold nobody: node tools/zone/rails.mjs --floors ${card.id}` : `MENDED ${card.id}: take its line out of HOLLOW`); if (floors && floors.length <= most) { if (!floors.length) passes(card); return; }
  expect(floors ?? [], `floors that are drawn and hold nobody: node tools/zone/rails.mjs --floors ${card.id}`).toEqual([]); passes(card);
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
