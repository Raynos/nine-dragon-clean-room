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
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { cellMid } from '../../src/core/space';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Catches, type Soft } from '../../src/move/catches';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { CARDS, laters, looksOf, settle, spread, type Box, type Card } from '../../src/zone/city/district';
import { edge, type Row } from '../../src/zone/city/edges';
import type { Game } from '../../pages/one/types';
import { Edge, closed, gateSolid, shuts } from '../../src/zone/city/edge';
import { unpackLand, type Land } from '../../src/zone/city/land';
import { undress } from '../../src/zone/city/undress';
import { dropsIn, type Drop } from '../../tools/zone/find-drops';
import { bodiesOf, bodyOf } from '../../src/zone/city/bodies';
import { drawnOf, piecesOf, railDrawn, rowOf, type Drawn, type SeenOnly, lies, type Piece } from '../../tools/zone/find-drawn';
import { RIM as YARD_RIM } from '../../src/districts/edge-gate-yard/where';
import { CORNER, D, HALF } from '../../src/districts/wire-bridge/where';
import { drawnFloors, floorsIn, spotsOf, type Hole } from '../../tools/zone/find-floors';
import { stoppedIn } from '../../tools/zone/find-steps';
import { NOBODYS } from '../../src/zone/city/side-rails';
import { touched } from '../../tools/zone/touched.ts';
import { areasOf, bareIn, gapsIn, guardRows, railsIn, type Bare, type Gap, type Rail } from '../../tools/zone/find-rails';

vi.mock('../../src/look/pictures', () => ({ compressed: async () => new THREE.Texture(), pictureAt: async () => new THREE.Texture() }));
/** so many pieces of one district are leapt at in the everyday run, spread over all of it: with 24 the run took 189 s */
const LEAPS = 3;
/** Here a railing that one sees and cannot walk over is enough, and nothing unseen stands over it (decided by the lead, 24 December 2026): no mission's beat plays in these streets, and whoever roams is held by no
 *  edge in any case. What is tried here instead: that he does not get over it without a leap */
const SEEN: ReadonlySet<string> = new Set(['the-arches', 'foundry-stair', 'black-streets-west', 'dyers-hall', 'gorge-lift', 'gorge-stairs', 'tea-terraces', 'dam-gardens', /* the round tower's railing, seen from its three neighbours too */ 'scrap-yard', 'pot-line', 'round-tower', 'lantern-hoist',
  /* the galleries round the opening between the square and the market: under them is the market's floor, 11 m down, which hurts and does not kill, and stairs lead up again. All other railings there keep their edges */ 'dragon-gate', 'night-market', /* one railing at the lunch line's wall */ 'north-road', /* the quay's chain, both bridges: mission 11 plays in a room under the quay, and west of it */ 'riverside', 'wheel-makers']);
/** Known, being mended: how many railings of an open district have no edge yet, and whose it is. A number may only go down; whoever lays the last edge takes the line out */
const OWED: Readonly<Record<string, readonly [railings: number, whose: string]>> = {};
/** Known, being mended (23 December 2026): how many drawn floors of an open district hold nobody, and whose it is. A number may only go down: one place more than it says is red, and
 *  whoever mends the last one takes the line out. The places: node tools/zone/rails.mjs --floors <id> */
const HOLLOW: Readonly<Record<string, readonly [places: number, whose: string]>> = { 'drowned-market': [1, 'D5'] };
/** What is drawn level with a floor, lies outside the railing, and is no floor: where, and what it is. By its place and not by a number, so that a hole on his side of the railing is
 *  still red. That he does not get over that railing, the leaps in the same test say */
const OUTSIDE: Readonly<Record<string, readonly [is: (at: Hole['at']) => boolean, what: string]>> = {
  'wire-bridge': [({ x, z }) => { const [dx, dz] = [x - CORNER[0], z - CORNER[1]]; return D[0] * dx + D[1] * dz > 0 && D[0] * dz - D[1] * dx < -(HALF + .12); }, 'the cables on their brackets, on the cliff side'],
  'black-streets-west': [({ z }) => z > 156.8, 'the floor of the shut house across its end, behind its solid front'],
  'edge-gate-yard': [({ x, z }) => z > YARD_RIM.south + .3 || x < YARD_RIM.west - .12, 'the ground inside the south shed, behind its firm front, and the two landing planks of the line beyond the west railing'],
};
/** Known: over how many edges of an open district a leap ends in his death, or where the floor map knows no way on, whose it is, and what about it. A number may only go down. It is
 *  tried on the server (drops-hold.test.ts), and here by: node tools/zone/rails.mjs --drops <id> */
const FALLS: Readonly<Record<string, readonly [edges: number, whose: string, what: string]>> = {};
/** m round the district's box that stand as well */
const ROUND = 25, { env } = process, path = env.CITY ?? `.vite/films/${now.file.split('/').pop()!}`, EDGES = 'src/zone/city/edges', DIR = `${EDGES}/${now.city}`, only = env.ONLY?.split(',');
const rows: Record<string, readonly Row[]> = Object.fromEntries((existsSync(DIR) ? readdirSync(DIR) : []).map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as Row[]]));
const zipped = (file: string): ArrayBuffer => new Uint8Array(gunzipSync(readFileSync(file))).buffer;
/** (a district that opens after a mission is open for whoever has finished it) */
const isOpen = (c: Card): boolean => !!(c.open || laters(c).some((l) => l.card.open)), tried = CARDS.filter((c) => (only ? only.includes(c.id) : isOpen(c)));
const meet = (a: Box, b: Box): boolean => (['x', 'y', 'z'] as const).every((k) => a.min[k] - ROUND < b.max[k] && b.min[k] < a.max[k] + ROUND);
const round = (card: Card): Card[] => CARDS.filter((c) => c === card || (isOpen(c) && areasOf(card).some((a) => areasOf(c).some((b) => meet(a, b)))));
/** Here a district is tried again only when its own files, its edges, or those of an open neighbour have changed since it last passed on this machine: to load them all takes two minutes. On the server all are, every time */
const KEPT = '.vite/rails-passed.json', asked = !!(env.ALL || env.BAKE || env.BARE || env.LIST || env.FLOORS || env.DROPS || env.DRAWN || env.STEPS || only), always = asked || !!env.CI, kept: Record<string, string> = !always && existsSync(KEPT) ? JSON.parse(readFileSync(KEPT, 'utf8')) as Record<string, string> : {};
const filesIn = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir, { recursive: true }) as string[] : []).filter((f) => /\.(ts|json)$/.test(f)).sort().map((f) => `${dir}/${f}`), text = new Map<string, string>(), printOf = (files: readonly string[]): string => { const h = createHash('sha256'); for (const f of files) { let t = text.get(f); if (t === undefined) text.set(f, t = existsSync(f) ? readFileSync(f, 'utf8') : ''); h.update(f).update(t); } return h.digest('hex').slice(0, 16); };
const prints = new Map(tried.map((c) => [c.id, printOf(['pages/city/now.json', /* (new floors were called green here without a try, and Engine Row was red on the server) */ `src/zone/city/ways/${now.city}.ways`, 'tests/zone/rails-hold.test.ts', 'tools/zone/find-rails.ts', 'tools/zone/find-floors.ts', 'src/zone/city/edges.ts', 'src/core/physics.ts', ...round(c).flatMap(({ id }) => [...filesIn(`src/districts/${id}`), `${DIR}/${id}.json`])])])), due = (c: Card): boolean => always || kept[c.id] !== prints.get(c.id);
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

/** all that a district draws, for the railings one only sees */ const seenOf = new Map<string, Drawn>();
/** what a district has set into the city */
const floorNets = new Map<string, Soft[]>();
async function solidsOf({ id }: Card): Promise<Solid[]> {
  const had = own.get(id); if (had) return had; const looks = await looksOf(id, { phone: false, done: () => true }), { at = { x: 0, y: 0, z: 0 }, ground } = looks; if (env.DRAWN) { if (tried.some((c) => c.id === id)) seenOf.set(id, drawnOf(looks)); } else if (!env.DROPS && !env.GAPS && !env.STEPS && tried.some((c) => c.id === id && due(c))) drawn.set(id, drawnFloors(looks));
  softs.set(id, (ground?.softs ?? []).map((b) => { const { hx, hy, hz } = spread(b); return { min: { x: b.x + at.x - hx, y: b.y + at.y - hy, z: b.z + at.z - hz }, max: { x: b.x + at.x + hx, y: b.y + at.y + hy, z: b.z + at.z + hz } }; }));
  // Only a net takes any fall. Keep the real shape for the walking
  // probe, including its rotation and the district's position.
  const nets = ground?.softs?.filter(s => s.kind === 'net');
  if (nets?.length) floorNets.set(id, nets.map(s => ({ ...s, x: s.x + at.x, y: s.y + at.y, z: s.z + at.z })));
  const all = (ground?.solids ?? []).map((b): Solid => ({ ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z })); own.set(id, all); return all;
}
const near = (b: Solid, areas: readonly Box[]): boolean => { const e = Math.hypot(b.hx, b.hy, b.hz) + ROUND; return areas.some(({ min, max }) => b.x + e > min.x && b.x - e < max.x && b.y + e > min.y && b.y - e < max.y && b.z + e > min.z && b.z - e < max.z); };
/** what becomes solid only when the page begins (`begin` of its look), because the lens has to pass through it */
const LATER: Readonly<Record<string, () => Promise<readonly Solid[]>>> = { 'coffin-row': async () => (await import('../../src/districts/coffin-row/life')).bodies() };
/** a street's own rule that holds him where nothing solid stands, for the same reason */
const RULE: Readonly<Record<string, (h: Climber) => Promise<{ tick(s: number): void }>>> = { 'temple-street': async (h) => (await import('../../src/districts/temple-street/rail')).holds({ hero: h } as unknown as Game) as { tick(s: number): void } };
// These are separate Rapier worlds, each including the surrounding
// districts' terrain. Free the native allocations even on a failed leap.
const worlds: Physics[] = [];
afterEach(() => { for (const p of worlds.splice(0)) p.world.free(); });

/** the city round a district, with all that this one and its open neighbours have set there */
async function placeOf(card: Card): Promise<{ place: Place; all: Solid[] }> {
  const areas = areasOf(card), s = M.cellSize / 2, all = solids.filter((b) => near(b, areas));
  for (const c of round(card)) all.push(...[...await solidsOf(c), ...await LATER[c.id]?.() ?? []].filter((b) => near(b, areas)));
  all.push(...(await bodiesOf(NOBODYS)).filter((b) => near(b, areas)));
  const physics = await Physics.create();
  worlds.push(physics);
  const place = new Place(physics, { solids: all, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } });
  for (const [id, tris] of land) { const { x, y, z } = cellMid(id); if (areas.some((a) => meet(a, { min: { x: x - s, y: y - s, z: z - s }, max: { x: x + s, y: y + s, z: z + s } }))) place.phys.addStatic([], tris); }
  place.phys.step(); place.phys.refreshQueries(); return { place, all };
}
/** how far below that floor he gets, running at the railing and jumping once or twice */
function falls(place: Place, r: Rail, twice: boolean, roams = false): number {
  const at = { x: r.x - r.out[0] * r.run, y: r.foot + .4, z: r.z - r.out[1] * r.run }, d = place.phys.cast(at.x, at.y + .6, at.z, 0, -1, 0, 3)?.t ?? 1; at.y += .65 - d;
  const h = new Climber(place, at, 0), pad = new CodePad(), look = { yaw: Math.atan2(r.out[0], r.out[1]) + Math.PI, pitch: 0 }; h.roams = roams;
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
/** what becomes of him after a fall of more than 6 m, by the game's own rules: he dies; no floor comes within 16 s; he lies where no way leads on; the border sets him back; he stands on a floor and walks on */
/** the cards for whoever has finished what opens them: otherwise a district that opens after a mission would set him back from its own floor */
const OPENED: readonly Card[] = CARDS.map((c) => (c.after?.card.open ? { ...c, ...c.after.card } : c));
type End = 'dies' | 'falls on' | 'shut in' | 'set back' | 'walks on' | 'held';
const WORST: readonly End[] = ['held', 'walks on', 'set back', 'shut in', 'falls on', 'dies'];
/** the map knows no way on from there, and it can miss a stair or the top of a stall: so he tries it himself, running and leaping, 5 s in each of eight directions */
function getsOut(place: Place, at: Vec, lands: (p: Vec) => boolean): boolean {
  for (let k = 0; k < 8; k++) {
    const h = new Climber(place, { ...at, y: at.y + .1 }, 0), pad = new CodePad(), a = k * Math.PI / 4, look = { yaw: a + Math.PI, pitch: 0 };
    for (let t = 0, n = 0; t < 5; t += M.tick, n++) { pad.now += M.tick; pad.world(Math.sin(a), Math.cos(a), look); if (n % 50 === 20) pad.press('jump'); else if (n % 50 === 26) pad.release('jump'); h.tick(pad, look); place.phys.step(); if (h.dead) break; if (n % 20 === 19 && h.heldFast && lands(h.pos)) return true; }
  }
  return false;
}
/** He runs at the edge and leaps just before it: at a walk and once, or at a run and twice. How far below that floor he comes, how far he got at all (whoever does not
 *  move has tried nothing), and whether a net or an awning took him */
async function leapsAt(place: Place, { p, out: [ox, oz], run }: Drop, hard: boolean, nets: readonly Box[], lands: (p: Vec) => boolean, by: string): Promise<{ fell: number; moved: number; net: boolean; end: End; at: Vec }> {
  const h = new Climber(place, { x: p.x - ox * run, y: p.y + .1, z: p.z - oz * run }, 0), rule = await RULE[by]?.(h), pad = new CodePad(), look = { yaw: Math.atan2(ox, oz) + Math.PI, pitch: 0 }, from = { ...h.pos }; let stood = p.y, fell = 0, moved = 0, leapt = 0, net = false, end: End = 'held', still = 0; const border = new Edge(OPENED); border.last = { at: { ...from }, facing: 0 }; const trace: string[] = [];
  for (let t = 0, n = 0; t < (fell > 6 ? 16 : 3.2); t += M.tick, n++) {
    pad.now += M.tick; if (n > 4 && fell <= 6) pad.world(ox, oz, look); else if (fell > 6) pad.world(0, 0, look); if (hard && n === 5) pad.press('dodge');
    const left = (p.x - h.pos.x) * ox + (p.z - h.pos.z) * oz; if (!leapt && n > 6 && (left < .15 || t > .8)) { pad.press('jump'); leapt = n; } else if (leapt && n === leapt + 4) pad.release('jump'); else if (hard && leapt && n === leapt + 18) pad.press('jump'); else if (hard && leapt && n === leapt + 22) pad.release('jump');
    h.tick(pad, look); rule?.tick(M.tick); place.phys.step(); const { x, y, z } = h.pos; if (h.heldFast) stood = y; else fell = Math.max(fell, stood - y); if (env.TRACE && n % 6 === 0) trace.push(`${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}${h.grounded ? 'g' : ''}`); moved = Math.max(moved, Math.hypot(x - from.x, z - from.z)); net ||= nets.some(({ min, max }) => x > min.x && x < max.x && z > min.z && z < max.z && y > min.y - .5 && y < max.y + .6);
    if (net) break; if (h.dead) { end = 'dies'; break; } if (border.tick(h, M.tick) && fell > 2) { end = 'set back'; break; }
    if (fell > 6) { still = h.heldFast ? still + M.tick : 0; if (still > 1.2) { end = lands(h.pos) || getsOut(place, { ...h.pos }, lands) ? 'walks on' : 'shut in'; break; } continue; }
    if (net || (leapt && n > leapt + 70 && h.grounded)) break;
  }
  if (env.TRACE && fell > 6 && !net) console.log(`TRACE ${hard ? 'hard' : 'soft'} from ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} towards ${ox},${oz} run ${run}: ${trace.join(' ')}`);
  if (fell > 6 && end === 'held' && !net) end = 'falls on'; return { fell, moved, net, end, at: { ...h.pos } };
}
/** every edge with a drop in the districts asked for: a table, and each place where he comes down more than 6 m below */
for (const card of tried) test.skipIf(!existsSync(path) || !env.DROPS)(`${card.id}: leaps at every edge of a floor`, async () => {
  // (and the shutters of the ways that lead nowhere yet, as the city sets them up: when such a way opens, its edge and what lies behind it count)
  const { place, all } = await placeOf(card), gates = closed(OPENED, () => true).map(gateSolid), laid = [...Object.values(rows).flat().map(edge), ...gates].filter((b) => near(b, areasOf(card))); place.phys.addStatic(laid); place.phys.step(); place.phys.refreshQueries();
  const by = `drops ${card.id}`; for (const b of [...await solidsOf(card), ...gates]) { if (b.edge) continue; const { min, max, on } = shuts(b); if (max.y > min.y) nav.close(min, max, by, on); }
  const { all: edges, edges: many, skipped, walked, air } = dropsIn(card, place, nav, spotsOf(card)), nets = [...softs.values()].flat(), over: (Drop & { fell: number; end: End; lies: Vec })[] = [], stuck: Drop[] = []; nav.open(by); let some = 0, caught = 0; const t0 = Date.now();
  /** a floor he knows from here, or one from which a long way leads on (300 m2) */
  const lands = (p: Vec): boolean => { const f = nav.nearestId(p, 1.5); if (f < 0) return false; const been = new Set([f]), todo = [f]; while (todo.length && been.size < 1200) { const g = todo.pop()!; if (walked.has(g)) return true; for (const q of nav.beside(g)) if (q >= 0 && !been.has(q)) { been.add(q); todo.push(q); } } return been.size >= 1200; };
  for (const d of edges) { let fell = 0, moved = 0, end: End = 'held', lies = d.p; for (const hard of [false, true]) { const r = await leapsAt(place, d, hard, nets, lands, card.id); if (WORST.indexOf(r.end) > WORST.indexOf(end)) { end = r.end; lies = r.at; } if (r.net) caught++; else fell = Math.max(fell, r.fell); moved = Math.max(moved, r.moved); if (end === 'dies') break; } if (fell > 6) over.push({ ...d, fell, end, lies }); else if (moved < .5) stuck.push(d); else if (fell > 2) some++; }
  console.log(`DROPS ${card.id} | edges ${many} | leapt at ${edges.length} | over ${over.length}: ${WORST.slice(1).reverse().map((w) => `${w} ${over.filter((o) => o.end === w).length}`).join(', ')} | comes down 2 to 6 m ${some} | did not move ${stuck.length} | in a net ${caught} | not tried: house wall ${skipped.wall}, less than 2 m down ${skipped.shallow}, meant ${skipped.meant} | map without a floor ${air.length}${air[0] ? ` (${air[0].x.toFixed(1)}, ${air[0].y.toFixed(1)}, ${air[0].z.toFixed(1)})` : ''} | ${all.length} solids, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const tell = (word: string, list: readonly (Drop & { fell?: number; lies?: Vec })[]): void => {
    const left = new Set(list), runs: (Drop & { fell?: number; lies?: Vec })[][] = []; for (const first of left) { left.delete(first); const run = [first]; for (const r of run) for (const q of left) if (q.out[0] === r.out[0] && q.out[1] === r.out[1] && q.what === r.what && Math.hypot(q.p.x - r.p.x, q.p.z - r.p.z) < 3.5 && Math.abs(q.p.y - r.p.y) < 1.5) { left.delete(q); run.push(q); } runs.push(run); }
    for (const run of runs.sort((a, b) => b.length - a.length)) { const [ox, oz] = run[0]!.out, k = ox ? 'z' : 'x', o = [...run].sort((a, b) => a.p[k] - b.p[k]), w = ({ p }: Drop): string => `${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`; console.log(`${word} ${card.id} | ${run.length} | ${w(o[0]!)}${run.length > 1 ? ` to ${w(o.at(-1)!)}` : ''} | towards ${ox ? (ox > 0 ? '+x' : '-x') : oz > 0 ? '+z' : '-z'} | ${run[0]!.what}${run[0]!.fell ? ` | ${Math.min(262, Math.max(...run.map((q) => q.deep))).toFixed(0)} m deep, comes to lie at ${(({ x, y, z }: Vec) => `${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`)(run[0]!.lies ?? run[0]!.p)}` : ''}`); }
  }; for (const w of WORST.slice(1).reverse()) tell(w.toUpperCase(), over.filter((o) => o.end === w)); tell('STILL', stuck);
  // (set back unharmed, or on a floor from which he walks on: that is no fault)
  const bad = over.filter((o) => ['dies', 'falls on', 'shut in'].includes(o.end)).length, [most, whose, what] = FALLS[card.id] ?? [0, '', '']; if (most && bad <= most) { console.warn(bad ? `KNOWN ${card.id} (${whose}): ${bad} of ${most} edges, ${what}` : `MENDED ${card.id}: take its line out of FALLS`); return; }
  expect(bad, `edges of ${card.id} from which a leap kills him or shuts him in (known: ${most}). The places stand above: DIES, FALLS ON, SHUT IN; or node tools/zone/rails.mjs --drops ${card.id}`).toBeLessThanOrEqual(most);
}, 900_000);
/** (asked for by name and not a district tried: that ended green, and proved nothing) */
test.skipIf(existsSync(path) || !asked)('the city is here to be tried', () => { expect(existsSync(path), `no file of the city at ${path}: CITY=<the .city.gz> or its place after the ids`).toBe(true); });
/** he is put down there: is he half a metre lower after a second? */
function sinks(place: Place, { x, y, z }: Hole['at']): boolean { const h = new Climber(place, { x, y: y + .05, z }, 0), pad = new CodePad(), look = { yaw: 0, pitch: 0 }; for (let t = 0; t < 1; t += M.tick) { pad.now += M.tick; h.tick(pad, look); place.phys.step(); if (h.pos.y < y - .5) return true; } return false; }
/** the holes in what it draws as a floor, each in words */
function floorsOf(card: Card, place: Place): string[] {
  // Dress installs these on the hero when a district enters the city.
  // Take them back out before checking the exposed railings.
  const nets = floorNets.get(card.id);
  if (!nets) return probeFloors(card, place);
  const catches = new Catches(place.phys);
  catches.add(card.id, nets);
  try { return probeFloors(card, place); }
  finally { catches.drop(card.id); }
}
function probeFloors(card: Card, place: Place): string[] {
  const points = drawn.get(card.id) ?? new Float32Array(), { level, away, holes } = floorsIn(points, place, nav, spotsOf(card), areasOf(card)), told = holes.filter((h) => sinks(place, h.at) && !OUTSIDE[card.id]?.[0](h.at)).map(({ size, at, wide, deep }) => `${size.toFixed(1)} m2 round ${at.x.toFixed(1)}, ${at.y.toFixed(2)}, ${at.z.toFixed(1)}, ${wide.toFixed(1)} by ${deep.toFixed(1)} m`);
  if (env.SAYS || env.FLOORS) { console.log(`FLOORS ${card.id}: ${level ? told.length || 'none' : 'NOT JUDGED, nothing it draws lies level with a floor he walks on'} (${points.length / 3} points drawn, ${level} by a floor${away ? `, ${away.toFixed(1)} m2 more where he does not get to on foot` : ''})`); for (const t of told) console.log(`HOLE ${card.id}: ${t}`); } return told;
}
for (const card of tried) test.skipIf(!existsSync(path) || !!env.LIST || !!env.DROPS || !!env.RUNS || !!env.GAPS || !!env.DRAWN || !!env.STEPS || !!env.WALKIN || !due(card))(`${card.id}: a leap at a railing does not take him over it, and there is a floor where one is drawn`, async () => {
  // (the railings are found before the file's edges stand: which of them need one is then its own question)
  const { place, all } = await placeOf(card), floors = env.BAKE || env.BARE ? null : floorsOf(card, place); if (env.FLOORS) { thickOf(card, place, all); return; } const rails = railsIn(card, all, place, nav); if (env.BAKE) rows[card.id] = rails.flatMap((r) => guardRows(r, place, nav));
  const laid = Object.values(rows).flat().map(edge).filter((b) => near(b, areasOf(card)));
  // (all of them, not only those that he leaps at)
  /* (the bodies laid along a drawn railing need none, by a tool or by a district's own `bar`, level and 1.1 m high: the neighbours' as well: one sees them and cannot walk through, and whoever leaps over one, leaps) */ const seenOnes = [...(await Promise.all(round(card).map((c) => bodiesOf(c.id)))).flat(), ...all.filter((b) => b.hull && !b.edge && Math.abs(b.hy - .55) < .01)], along = (r: Rail): boolean => seenOnes.some((b) => { const q = spread(b); return Math.abs(r.x - q.x) < q.hx + .3 && Math.abs(r.z - q.z) < q.hz + .3 && Math.abs(r.foot - (q.y - q.hy)) < 2 * q.hy; });
  const bare = railsIn(card, [...all, ...laid], place, nav).filter((r) => !r.held && !along(r));
  const [owed, by] = env.ALL ? [0, ''] : OWED[card.id] ?? [0, '']; if (owed) console.warn(bare.length ? `KNOWN ${card.id} (${by}): ${bare.length} of ${owed} railings over a drop still have no edge: node tools/zone/rails.mjs ${card.id}` : `MENDED ${card.id}: take its line out of OWED`);
  const seen = !env.ALL && SEEN.has(card.id); if (seen) expect(Array.from({ length: Math.min(8, bare.length) }, (_, i) => bare[Math.floor(i * bare.length / Math.min(8, bare.length))]!).filter((r) => runsOver(place, r, [false])).map((r) => [r.x, r.foot, r.z].map((v) => v.toFixed(1)).join(', ')), 'railings he walks over, without a leap').toEqual([]);
  if (!env.BARE && !seen && bare.length > owed) expect(bare.map((r) => [r.x, r.foot, r.z].map((v) => v.toFixed(1)).join(', ')), `railings over a drop without an edge: node tools/zone/rails.mjs ${card.id}`).toEqual([]);
  // (not where the edge is known to be missing: there he goes over)
  const sure = rails.filter((q) => !along(q) && !bare.some((b) => b.x === q.x && b.z === q.z && b.foot === q.foot)), n = Math.min(LEAPS, sure.length), at = env.ALL ? rails : Array.from({ length: n }, (_, i) => sure[Math.floor(i * sure.length / n)]!);
  // (in the free city he goes where he likes: where he gets over without the file's edges he gets over with them too)
  const goes = (r: Rail): boolean => [false, true].some((twice) => falls(place, r, twice, true) > 3), free = env.BARE ? [] : at.filter((r) => !r.held && goes(r));
  if (!env.BARE) { place.phys.addStatic(laid); place.phys.step(); place.phys.refreshQueries(); }
  if (env.SAYS || env.BAKE) console.log(`FREE ${card.id}: a roaming hero leaps over ${free.length} of the ${at.filter((r) => !r.held).length} tried that have an edge of the file`);
  expect(free.filter((r) => !goes(r)).map((r) => [r.x, r.foot, r.z].map((v) => v.toFixed(1)).join(', ')), 'railings where an unseen edge holds a hero who roams').toEqual([]);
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
/** he runs at a railing without a leap, straight and aslant, at a walk and with a dash: how he gets over it all the same, or nothing. (Only if he passes at the railing itself: past its end he may be on a stair, and a fall further on is another railing's) */
function runsOver(place: Place, r: Rail, dashes: readonly boolean[] = [false, true]): string {
  for (const turn of [0, -.8, .8]) for (const dash of dashes) {
    const c = Math.cos(turn), q = Math.sin(turn), ox = r.out[0] * c - r.out[1] * q, oz = r.out[0] * q + r.out[1] * c, at = { x: r.x - ox * r.run * 1.3, y: r.foot + .5, z: r.z - oz * r.run * 1.3 }, d = place.phys.cast(at.x, at.y + .6, at.z, 0, -1, 0, 3)?.t; if (d === undefined) continue; at.y += .65 - d; if (at.y > r.foot + 1) continue; /* (that is on the railing's own top) */
    const h = new Climber(place, at, 0), pad = new CodePad(), look = { yaw: Math.atan2(ox, oz) + Math.PI, pitch: 0 }; h.roams = true; let last = at.y, where = '', past = false, before = -1;
    for (let t = 0, n = 0; t < 2.8; t += M.tick, n++) {
      pad.now += M.tick; if (n > 30) pad.world(ox, oz, look); /* (he has landed by then: steered out of the fall his hands take the rail) */ if (dash && n === 34) pad.press('dodge'); h.tick(pad, look); place.phys.step();
      const dx = h.pos.x - r.x, dz = h.pos.z - r.z, on = dx * r.out[0] + dz * r.out[1]; if (before < 0 && on >= 0) past = Math.abs(dx * r.out[1] - dz * r.out[0]) < .9 && Math.abs(h.pos.y - r.foot - .5) < 1.6; before = on;
      if (h.grounded) { last = h.pos.y; where = `${h.pos.x.toFixed(1)}, ${h.pos.y.toFixed(1)}, ${h.pos.z.toFixed(1)}`; } if (h.pos.y < last - 4) { if (!past) break; return `${turn} ${dash ? 'dash' : 'walk'} from ${where}, began ${(at.y - r.foot).toFixed(2)} over its foot, ${(r.run * 1.3).toFixed(1)} m off`; }
    }
  }
  return '';
}
/** at every railing of a district */
for (const card of tried) test.skipIf(!existsSync(path) || !env.RUNS)(`${card.id}: nobody runs over a railing`, async () => {
  const { place, all } = await placeOf(card), rails = [...railsIn(card, all, place, nav), ...railsIn(card, all, place, nav, true)], over: string[] = [];
  for (const r of rails) {
    const how = runsOver(place, r);
    if (how) over.push(`${r.x.toFixed(1)}, ${r.foot.toFixed(1)}, ${r.z.toFixed(1)}: ${how}`);
  }
  console.log(`RUNS ${card.id}: ${rails.length} railings, ${over.length} let him run over`); for (const o of over) console.log(`RUNOVER ${card.id} ${o}`);
}, 600_000);
/** he walks and dodges out through a gap between two railings, without a leap: how, or nothing */
function goesOut(place: Place, { mid, out, a, b, wide }: Gap): string {
  const ux = (b[0] - a[0]) / wide, uz = (b[2] - a[2]) / wide;
  for (const along of [0, -.25, .25]) for (const turn of [0, -.5, .5]) for (const dodge of [false, true]) {
    const c = Math.cos(turn), s = Math.sin(turn), dx = out[0] * c - out[1] * s, dz = out[0] * s + out[1] * c, x = mid.x + ux * wide * along - out[0] * 1.1, z = mid.z + uz * wide * along - out[1] * 1.1, d = place.phys.cast(x, mid.y + .9, z, 0, -1, 0, 1.6)?.t; if (d === undefined || /* (he goes from the floor: on 25 December 2026 it set him on top of a new railing, from which he fell on the other side) */ d < .6) continue;
    const h = new Climber(place, { x, y: mid.y + .95 - d, z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(dx, dz) + Math.PI, pitch: 0 }; h.roams = true; const from = h.pos.y; let stood = from, across = false, /* m from the gap where he stood last: further on it is another place */ off = 0;
    for (let t = 0, n = 0; t < 2.2; t += M.tick, n++) { pad.now += M.tick; if (n > 8 && (!dodge || n < 16)) pad.world(dx, dz, look); else pad.world(0, 0, look); if (dodge && n === 10) pad.press('dodge'); if (n === 15) pad.release('dodge'); h.tick(pad, look); place.phys.step(); const px = h.pos.x - mid.x, pz = h.pos.z - mid.z; if (Math.abs(px * ux + pz * uz) < wide / 2 + .3 && px * out[0] + pz * out[1] > .1 && h.pos.y > from - 1) across = true; if (h.grounded) { stood = h.pos.y; off = Math.hypot(px, pz); } if (h.pos.y < stood - 6) { if (across && off < wide / 2 + 1) return `${dodge ? 'a dodge' : 'a walk'}, turned ${turn}`; break; } }
  }
  return '';
}
/** m from a gang's ground, and from a way on foot: nearer than that no railing may leave a hole */
const BY_GANG = 25, BY_WAY = 4;
const ZONES = import.meta.glob('../../src/districts/*/zone.ts');
/** m from there to the ground of the nearest gang of the districts round it, if its men and he get there on foot (a roof over their heads is far from them) */
async function toGang(card: Card, { mid, out }: Gap): Promise<number> {
  const at = { x: mid.x - out[0] * .8, y: mid.y, z: mid.z - out[1] * .8 }; let least = Infinity;
  for (const { id } of round(card)) {
    const m = await ZONES[`../../src/districts/${id}/zone.ts`]?.() as { zone?: { camps?: readonly { box: Box; mark: Vec }[] } } | undefined;
    for (const { mark, box: { min, max } } of m?.zone?.camps ?? []) { const far = Math.hypot(Math.max(0, min.x - at.x, at.x - max.x), Math.max(0, min.z - at.z, at.z - max.z)); if (at.y < min.y - 8 || at.y > max.y + 8 || far > BY_GANG || far >= least) continue; if (nav.path(mark, at)?.length) least = far; }
  }
  return least;
}
/** m from there to the nearest way on foot of the district: from gate to gate, and from there to each of its places */
const walked = new Map<string, readonly Vec[][]>();
function toWay(card: Card, p: Vec): number {
  let lines = walked.get(card.id); if (!lines) {
    const gates = [...(card.ways ?? []), ...(card.joins ?? [])].map((w) => w.at), spots = Object.values(card.spots).map((q) => ('at' in q ? (q as { at: Vec }).at : q as unknown as Vec)), all: Vec[][] = [], from = gates[0] ?? spots[0];
    if (from) for (const to of [...gates.slice(1), ...spots]) { const way = nav.path(from, to); if (way?.length) all.push(way.map(({ x, y, z }) => ({ x, y, z }))); } walked.set(card.id, lines = all);
  }
  let least = Infinity; for (const l of lines) for (let i = 1; i < l.length; i++) { const a = l[i - 1]!, b = l[i]!, dx = b.x - a.x, dz = b.z - a.z, k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); if (Math.abs(a.y + (b.y - a.y) * k - p.y) < 2.5) least = Math.min(least, Math.hypot(a.x + dx * k - p.x, a.z + dz * k - p.z)); } return least;
}
interface Open extends Gap { gang: number; way: number; how: string; /** m down behind it */ deep: number }
async function openGaps(card: Card, place: Place, all: readonly Solid[]): Promise<{ asked: number; open: Open[] }> {
  const gaps = gapsIn(card, all, place, nav), open: Open[] = []; for (const g of gaps) { const how = goesOut(place, g), { mid: m, out: [ox, oz] } = g, deep = Math.max(...[1.3, 2].map((k) => (place.phys.cast(m.x + ox * k, m.y + .5, m.z + oz * k, 0, -1, 0, 262)?.t ?? 262) - .5)); if (how) open.push({ ...g, how, deep, gang: await toGang(card, g), way: toWay(card, g.mid) }); } return { asked: gaps.length, open };
}
const atOf = (v: Vec): string => [v.x, v.y, v.z].map((n) => n.toFixed(1)).join(', '), counts = (g: Open): boolean => g.gang <= BY_GANG || g.way <= BY_WAY;
for (const card of tried) test.skipIf(!existsSync(path) || !env.STEPS)(`${card.id}: the arrow's ways against what is solid`, async () => {
  const { place, all } = await placeOf(card), { floors, stopped } = stoppedIn([card.box], all, place, nav), v = (q: number): string => q.toFixed(1);
  for (const { n, x, y, z, to, by } of stopped) console.log(`STOPPED ${card.id}: ${n} floors, ${v(x)} ${v(y)} ${v(z)} to ${v(to.x)} ${v(to.z)}, by ${by}`); console.log(`STEPS ${card.id}: ${floors} floors, ${stopped.reduce((n, q) => n + q.n, 0)} stopped in ${stopped.length} places`);
}, 1_200_000);
/** Gaps on a way that are meant: a ladder, a jump, a way out, a lift, a boat. Each says why. What is not here is a fault: close it (src/zone/city/side-rails.ts), or write here what it is for */
const MEANT = JSON.parse(readFileSync('tests/zone/meant-gaps.json', 'utf8')) as { of: string; at: [number, number, number]; /** a fault that is known and not closed yet: said in every run, and nobody may add one */ open?: true; why: string }[], meant = (g: Open): (typeof MEANT)[number] | undefined => MEANT.find(({ at: [x, y, z] }) => Math.hypot(g.mid.x - x, g.mid.y - y, g.mid.z - z) < 1.5);
/** in the everyday run only the districts that the change here touches are asked, half a minute each; on the server gaps.yml asks those of every push */ const mine = new Set(env.CI || env.GAPS ? [] : touched());
// (on 24 December 2026 the list of a run showed a hole of 11 m beside a stair, and nobody read it: a list that is only printed holds nobody)
for (const card of tried) test.skipIf(!existsSync(path) || (!env.GAPS && (!!only || !!env.LIST || !!env.DROPS || !!env.RUNS || !!env.DRAWN || !!env.STEPS || !!env.WALKIN || !!env.BAKE || !!env.BARE || !!env.FLOORS || !!env.CI || !mine.has(card.id))))(`${card.id}: between two railings`, async () => {
  const { place, all } = await placeOf(card), { asked: n, open } = await openGaps(card, place, all), end = (v: readonly number[]): string => v.map((q) => q.toFixed(2)).join(' ');
  const bad = open.filter((g) => g.way <= BY_WAY && !meant(g)).map((g) => `${atOf(g.mid)}: ${g.deep.toFixed(0)} m deep, ${g.wide.toFixed(1)} m wide, ${g.how}`);
  if (env.GAPS) { console.log(`GAPS ${card.id}: ${n} asked, ${open.length} open, ${open.filter(counts).length} of them by a gang or on a way`); for (const g of open.sort((q, r) => Number(counts(r)) - Number(counts(q)) || r.deep - q.deep)) console.log(`GAP ${card.id} | ${counts(g) ? 'COUNTS' : 'far'}${meant(g)?.open ? ', KNOWN' : meant(g) ? ', meant' : ''} | ${g.deep.toFixed(0)} m deep | ${atOf(g.mid)} | ${g.wide.toFixed(1)} m, ${end(g.a)} to ${end(g.b)} | gang ${g.gang.toFixed(0)} m, way ${g.way.toFixed(0)} m | ${g.how}`); }
  for (const g of open) { const m = meant(g); if (m?.open && g.way <= BY_WAY) console.warn(`KNOWN ${card.id}: he still falls through at ${atOf(g.mid)}, ${g.deep.toFixed(0)} m deep`); }
  expect(bad, 'he falls through beside a way: close it (src/zone/city/side-rails.ts), or say in tests/zone/meant-gaps.json what it is for').toEqual([]);
}, 600_000);
/** he goes over that edge on foot, straight or aslant, at a walk or in a dodge: how many metres he falls, or 0 */
function passes3(place: Place, p: Vec, [ox, oz]: readonly [number, number], /** m out from p that the railing stands: he comes from before it */ rail = 0, /** is the railing drawn at that place, over whoever's feet are so high? (Else he flew over it in a dash, and that is a leap of his own) */ there: (at: Vec) => boolean = () => true, tell?: (how: string) => void): number {
  const back = Math.max(.3, .5 - rail);
  for (const turn of [0, -.5, .5]) for (const dodge of [false, true]) {
    const c = Math.cos(turn), s = Math.sin(turn), dx = ox * c - oz * s, dz = ox * s + oz * c, h = new Climber(place, { x: p.x - ox * back, y: p.y + .1, z: p.z - oz * back }, 0), pad = new CodePad(), look = { yaw: Math.atan2(dx, dz) + Math.PI, pitch: 0 }; h.roams = true; let stood = p.y, off = 0, was: Vec | null = null, stands = false; const road: string[] = [];
    for (let t = 0, n = 0; t < 1.8; t += M.tick, n++) { pad.now += M.tick; if (n > 6 && (!dodge || n < 14)) pad.world(dx, dz, look); else pad.world(0, 0, look); if (dodge && n === 8) pad.press('dodge'); if (n === 13) pad.release('dodge'); h.tick(pad, look); place.phys.step(); if (tell && n % 6 === 0) road.push(`${h.pos.x.toFixed(2)} ${h.pos.y.toFixed(2)} ${h.pos.z.toFixed(2)}${h.grounded ? '' : ' air'}`); if (h.grounded) { if (n < 14 && Math.abs(h.pos.y - p.y) < .6) stands = true; stood = h.pos.y; off = Math.hypot(h.pos.x - p.x, h.pos.z - p.z); } if (!was && (h.pos.x - p.x) * ox + (h.pos.z - p.z) * oz > rail) was = { x: h.pos.x - ox * rail, y: h.pos.y, z: h.pos.z - oz * rail };
      if (h.pos.y < stood - 2.5) { if (/* (behind a railing far inside the edge there may be no floor: put there he only falls) */ stands && off < 1.6 && (!was || there(was))) { tell?.(`turned ${turn}${dodge ? ', dodge' : ''}, crosses its line at ${was ? atOf(was) : 'no place'}: ${road.join(' > ')}`); return stood - h.pos.y; } break; } }
  }
  return 0;
}
/** Of the pieces for one district those that shut no way: with them he comes from each of its places and gates to the same others as before. One that shuts a way is halved, and the half that still does is
 *  left out: a railing's row of finds may run on across the head of a flight */
function openOnly(card: Card, pieces: readonly Piece[]): Piece[] {
  const spots: Vec[] = []; /* (with the places of a later part of the story) */ for (const over of [false, true]) { settle(() => over); spots.push(...Object.values(card.spots).map((q) => q.at)); } settle(() => false);
  const starts = [...spots, ...(card.ways ?? []).map((w) => w.at), ...(card.joins ?? []).map((w) => w.at)].map((at) => nav.nearestId(at, 1.5)).filter((f) => f >= 0);
  const groups = (): string => { const of = new Map<number, number>(); return starts.map((f, i) => { if (!of.has(f)) { const todo = [f]; of.set(f, i); while (todo.length) for (const g of nav.beside(todo.pop()!)) if (g >= 0 && !of.has(g)) { of.set(g, i); todo.push(g); } } return of.get(f)!; }).join(); };
  const by = `laid ${card.id}`, was = groups(), kept: Piece[] = [], todo = [...pieces], close = (q: Piece): void => { const { min, max, on } = shuts(bodyOf(rowOf(q) as unknown as Parameters<typeof bodyOf>[0])); nav.close(min, max, by, on); };
  while (todo.length) {
    const q = todo.shift()!; close(q); if (groups() === was) { kept.push(q); continue; } nav.open(by); kept.forEach(close);
    const mid = q.a.map((v, i) => (v + q.b[i]!) / 2) as [number, number, number]; if (Math.hypot(q.b[0] - q.a[0], q.b[2] - q.a[2]) > 1) todo.unshift({ ...q, b: mid }, { ...q, a: mid }); else console.log(`SHUTS ${card.id}: left out ${q.a.map((v) => v.toFixed(1)).join(' ')} to ${q.b.map((v) => v.toFixed(1)).join(' ')}`);
  }
  nav.open(by); return kept;
}
/** a railing at the seam of two districts stands over the last floor of the other: so far beyond its own box each looks */
const SEAM = 2, wider = ({ min, max }: Box): Box => ({ min: { x: min.x - SEAM, y: min.y - SEAM, z: min.z - SEAM }, max: { x: max.x + SEAM, y: max.y + SEAM, z: max.z + SEAM } });
for (const card of tried) test.skipIf(!existsSync(path) || !env.DRAWN)(`${card.id}: railings one only sees`, async () => {
  const { place } = await placeOf(card), seen = seenOf.get(card.id), id = card.id, by = `drawn ${id}`; if (!seen) throw new Error(`${id} has no look`);
  for (const b of await solidsOf(card)) { if (b.edge) continue; const { min, max, on } = shuts(b); if (max.y > min.y) nav.close(min, max, by, on); }
  const { all: edges, edges: many } = dropsIn({ ...card, leaps: undefined, walk: (card.walk ?? [card.box]).map(wider) }, place, nav, spotsOf(card), .8, 3, /* (behind the stair's railing in the Night Market stands a house, half a metre off, and he fell between them; and flights overhead are no wall) */ false), found: SeenOnly[] = []; let shown = 0;
  for (const d of edges) { const rail = railDrawn(seen, d.p, d.out); if (!rail) continue; shown++; if (passes3(place, d.p, d.out, rail.off, (at) => !!railDrawn(seen, at, d.out))) found.push({ p: d.p, out: d.out, ...rail }); }
  const left = new Set(found), runs: (typeof found)[] = []; for (const first of left) { left.delete(first); const run = [first]; for (const r of run) for (const q of left) if (Math.hypot(q.p.x - r.p.x, q.p.z - r.p.z) < 1.8 && Math.abs(q.p.y - r.p.y) < .8) { left.delete(q); run.push(q); } runs.push(run); }
  console.log(`DRAWN ${id}: ${edges.length} edges with 3 m or more below (${many} in all), a railing is only seen at ${shown}, he goes through at ${found.length}, in ${runs.length} places`);
  // (what bodies along them would do; LAY=1 writes them to where the game takes them from, src/zone/city/bodies.ts)
  const pieces: Piece[] = []; let still = found; for (let round = 0; round < 3 && still.length; round++) {
    const more = piecesOf(still, (p, out) => !!railDrawn(seen, p, out)).filter((q) => !pieces.some((had) => lies(had, q))), free = openOnly(card, more); if (!free.length) break; pieces.push(...free);
    place.phys.addStatic(free.map((q) => bodyOf(rowOf(q) as unknown as Parameters<typeof bodyOf>[0]))); place.phys.step(); place.phys.refreshQueries(); still = found.filter((f) => passes3(place, f.p, f.out, f.off, (at) => !!railDrawn(seen, at, f.out)));
  }
  console.log(`BODIES ${id}: ${pieces.length} long ones, ${pieces.reduce((n, { a, b }) => n + Math.hypot(b[0] - a[0], b[2] - a[2]), 0).toFixed(0)} m; with them he still goes through at ${still.length}${still.length ? `: ${still.slice(0, 20).map((f) => atOf(f.p)).join(' | ')}` : ''}`);
  if (env.SAYS) for (const q of pieces) console.log(`PIECE ${id}: ${q.a.map((v) => v.toFixed(2)).join(' ')} to ${q.b.map((v) => v.toFixed(2)).join(' ')}, ${q.high} high`);
  if (env.SAYS) for (const f of still.slice(0, 12)) passes3(place, f.p, f.out, f.off, (at) => !!railDrawn(seen, at, f.out), (how) => console.log(`STILL ${id}: ${atOf(f.p)}, out ${f.out.map((v) => v.toFixed(2)).join(' ')}, rail ${f.off.toFixed(2)}, ${how}`));
  nav.open(by); if (env.LAY && pieces.length) { const file = `src/zone/city/bodies/${now.city}/${id}.json`, had = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) as unknown[] : []; writeFileSync(file, `[${[...had, ...pieces.map(rowOf)].map((q) => JSON.stringify(q)).join(',\n')}]\n`); }
  for (const run of runs.sort((a, b) => b.length - a.length)) { const lo = (k: 'x' | 'y' | 'z'): string => Math.min(...run.map((r) => r.p[k])).toFixed(1), hi = (k: 'x' | 'y' | 'z'): string => Math.max(...run.map((r) => r.p[k])).toFixed(1), g = { mid: run[0]!.p, out: run[0]!.out, a: [0, 0, 0], b: [0, 0, 0], wide: 1 } as Gap, gang = await toGang(card, g), way = toWay(card, g.mid);
    console.log(`SEENONLY ${id} | ${gang <= BY_GANG || way <= BY_WAY ? 'COUNTS' : 'far'} | ${run.length} | x ${lo('x')}..${hi('x')} y ${lo('y')}..${hi('y')} z ${lo('z')}..${hi('z')} | ${run[0]!.off.toFixed(1)} m out, ${run[0]!.high.toFixed(1)} m high | gang ${gang.toFixed(0)} m, way ${way.toFixed(0)} m`); }
}, 900_000);
const PLANS = import.meta.glob('../../src/districts/*/plan.ts');
for (const card of tried) test.skipIf(!existsSync(path) || !env.WALKIN)(`${card.id}: he walks into its fronts`, async () => {
  const { place } = await placeOf(card), m = await PLANS[`../../src/districts/${card.id}/plan.ts`]?.() as { QUARTER?: { y: number; plan: { fronts: { id: string; left: number[]; right: number[] }[] } } } | undefined; let n = 0, fell = 0, far = 0; if (!m?.QUARTER) { console.log(`WALKIN ${card.id}: not made by quarter.ts, not asked`); return; }
  for (const f of m.QUARTER.plan.fronts) { const [ax, az] = f.left as [number, number], [bx, bz] = f.right as [number, number], long = Math.hypot(bx - ax, bz - az), ox = (bz - az) / long, oz = -(bx - ax) / long;
    for (let k = .3; k < long; k += .7) for (const turn of [0, -.6, .6]) { const sx = ax + (bx - ax) * k / long, sz = az + (bz - az) * k / long, c = Math.cos(turn), q = Math.sin(turn), dx = ox * c - oz * q, dz = ox * q + oz * c, h = new Climber(place, { x: sx - ox * 1.2, y: m.QUARTER.y + .15, z: sz - oz * 1.2 }, 0), pad = new CodePad(), look = { yaw: Math.atan2(dx, dz) + Math.PI, pitch: 0 }; h.roams = true; n++; let last = '', bad = false;
      for (let t = 0, i = 0; t < 3; t += M.tick, i++) { pad.now += M.tick; if (i > 10) pad.world(dx, dz, look); h.tick(pad, look); place.phys.step(); if (h.grounded) { last = `${h.pos.x.toFixed(1)}, ${h.pos.y.toFixed(1)}, ${h.pos.z.toFixed(1)}`; } if (h.pos.y < m.QUARTER.y - 3) { bad = true; break; } }
      const into = (h.pos.x - sx) * ox + (h.pos.z - sz) * oz; if (!bad) far = Math.max(far, into); if (bad) { fell++; console.log(`FELL ${card.id} ${f.id} at ${k.toFixed(1)} turned ${turn}: last stood ${last}`); } } }
  console.log(`WALKIN ${card.id}: ${n} times into its fronts, fell ${fell}, got at most ${far.toFixed(1)} m in`);
}, 600_000);
/** he walks at it, without a jump: is he 3 m lower after 1.5 s? */
function walksOff(place: Place, { p, out: [ox, oz] }: Bare): boolean {
  const h = new Climber(place, { x: p.x, y: p.y + .05, z: p.z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(ox, oz) + Math.PI, pitch: 0 };
  for (let t = 0; t < 1.5; t += M.tick) { pad.now += M.tick; pad.world(ox, oz, look); h.tick(pad, look); place.phys.step(); if (h.pos.y < p.y - 3) return true; } return false;
}
for (const card of tried) test.skipIf(!existsSync(path) || !env.LIST)(`${card.id}: where a floor ends over a drop and nothing stands there`, async () => {
  const { place, all } = await placeOf(card), by = `list ${card.id}`; for (const b of await solidsOf(card)) { if (b.edge) continue; const { min, max, on } = shuts(b); if (max.y > min.y) nav.close(min, max, by, on); }
  const left = new Set(bareIn(card, all, place, nav, Object.values(card.spots).map((q) => q.at)).filter((b) => walksOff(place, b))); nav.open(by);
  // (side by side, and facing the same way, they are one)
  const runs: Bare[][] = []; for (const first of left) { left.delete(first); const run = [first]; for (const r of run) for (const q of left) if (q.out[0] === r.out[0] && q.out[1] === r.out[1] && Math.hypot(q.p.x - r.p.x, q.p.z - r.p.z) < 1.2 && Math.abs(q.p.y - r.p.y) < .7) { left.delete(q); run.push(q); } runs.push(run); }
  const from = (r: Bare): string => `${r.p.x.toFixed(1)}, ${r.p.y.toFixed(1)}, ${r.p.z.toFixed(1)}`, far = (r: readonly Bare[]): number => Math.hypot(r.at(-1)!.p.x - r[0]!.p.x, r.at(-1)!.p.z - r[0]!.p.z) + .5;
  for (const run of runs) { const [ox] = run[0]!.out; run.sort((a, b) => (ox ? a.p.z - b.p.z : a.p.x - b.p.x)); }
  for (const r of runs.sort((a, b) => far(b) - far(a))) { const [ox, oz] = r[0]!.out, drop = Math.min(...r.map((q) => q.drop)); console.log(`BARE ${card.id}: ${far(r).toFixed(1)} m from ${from(r[0]!)} to ${from(r.at(-1)!)}, the drop towards ${ox ? (ox > 0 ? '+x' : '-x') : oz > 0 ? '+z' : '-z'}, ${drop < 250 ? `${drop.toFixed(0)} m` : 'more than 25 m'}`); }
}, 240_000);
