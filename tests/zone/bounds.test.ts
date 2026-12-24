// Does what holds him match what he sees? The same rays from every floor he gets to on foot (ROOFS=1: from every floor there is) against all that is solid and against all that is
// drawn, in one district with its neighbours as they stand in the game:
//
//   ONLY=<id> node_modules/.bin/vitest run --reporter=dot tests/zone/bounds.test.ts       a minute or two a district; the answer: .vite/bounds/<id>.txt
//
// ghosts   solid, and nothing drawn there: he runs into nothing (a hidden house of the city whose district draws its front elsewhere, a district's own unseen wall)
// through  drawn at two heights of his body, and nothing solid there: he walks or climbs through it
// air      floors he stands on where none is drawn
// Without ONLY it does nothing. It doesn't know people, nor what a story sets up later, and it leaves out the unseen edges (src/core/physics.ts).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three/webgpu';
import { beforeAll, expect, test, vi } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { cellMid } from '../../src/core/space';
import { M } from '../../src/metrics';
import { builtCity, type Packed } from '../../src/page/city-file';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { CARDS, inside, laters, looksOf, spread, type Box, type Card } from '../../src/zone/city/district';
import { unpackLand, type Land } from '../../src/zone/city/land';
import { undress } from '../../src/zone/city/undress';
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
  if (!existsSync(path) || !tried.length) return;
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file); solids = builtCity(file, places as never).geo.solids as Solid[];
  land = unpackLand(zipped(`src/zone/city/land/${now.city}.land`)); const ways = new Ways(zipped(`src/zone/city/ways/${now.city}.ways`)); nav = new TileNav(); for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
}, 240_000);
/** what becomes solid only when the page begins (`begin` of its look), because the lens has to pass through it */
const LATER: Readonly<Record<string, () => Promise<readonly Solid[]>>> = { 'coffin-row': async () => (await import('../../src/districts/coffin-row/life')).bodies() };
const near = (b: Solid, areas: readonly Box[]): boolean => { const e = Math.hypot(b.hx, b.hy, b.hz) + ROUND; return areas.some(({ min, max }) => b.x + e > min.x && b.x - e < max.x && b.y + e > min.y && b.y - e < max.y && b.z + e > min.z && b.z - e < max.z); };
interface Drawn { triangles: number; build(): THREE.BufferGeometry }
/** m: how far a ray goes; how far drawn and solid may lie apart; how near something of the other kind excuses it (the bars of a railing, a stall's legs); how high over the floor; how many ways */
const FAR = 3.5, APART = .45, BY = .4, HIGH = [.5, 1.05, 1.55] as const, WAYS = 16, f1 = (v: number): string => v.toFixed(1), at3 = (p: Vec): string => `${f1(p.x)}, ${f1(p.y)}, ${f1(p.z)}`;

test.each(tried.map((c) => [c.id, c] as const))('%s', async (_, card) => {
  const areas = areasOf(card), s = M.cellSize / 2, cards = round(card), hidden = cards.flatMap((c) => c.covers ?? []), W = await Physics.create(), D = await Physics.create();
  const whose = new Map<RAPIER.Collider, { from: string; b: Solid }>(), shown = new Map<RAPIER.Collider, string>();
  const solid = (b: Solid, from: string): void => { if (b.edge) return; const body = W.addStatic([b]); whose.set(body.collider(0), { from, b }); }, draws = (body: RAPIER.RigidBody, name: string): void => { if (body.numColliders()) shown.set(body.collider(0), name); };
  for (const b of solids) if (near(b, areas)) { const bare = hidden.some((h) => inside(spread(b), h)); solid(b, bare ? 'city, hidden' : 'city'); if (!bare) draws(D.addStatic([b]), 'city'); }
  for (const [id, tris] of land) { const { x, y, z } = cellMid(id); if (areas.some((a) => meet(a, { min: { x: x - s, y: y - s, z: z - s }, max: { x: x + s, y: y + s, z: z + s } }))) { W.addStatic([], tris); draws(D.addStatic([], tris), 'land'); } }
  const one = new THREE.Matrix4(), clip = { min: { x: Math.min(...areas.map((a) => a.min.x)) - ROUND, y: Math.min(...areas.map((a) => a.min.y)) - ROUND, z: Math.min(...areas.map((a) => a.min.z)) - ROUND }, max: { x: Math.max(...areas.map((a) => a.max.x)) + ROUND, y: Math.max(...areas.map((a) => a.max.y)) + ROUND, z: Math.max(...areas.map((a) => a.max.z)) + ROUND } };
  for (const c of cards) {
    const looks = await looksOf(c.id, { phone: false, done: () => true }), { at = { x: 0, y: 0, z: 0 }, ground, look = {}, things = [] } = looks;
    for (const b of [...ground?.solids ?? [], ...await LATER[c.id]?.() ?? []]) { const q = { ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z }; if (near(q, areas)) solid(q, c.id); }
    for (const b of ground?.softs ?? []) { const q = { ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z } as unknown as Solid; if (near(q, areas)) solid({ ...q, tone: 'wall' }, `${c.id}, soft`); }
    const lay = (g: THREE.BufferGeometry, name: string, m?: THREE.Matrix4): void => {
      const p = g.getAttribute('position'), ix = g.index; if (!p) return; const v = new THREE.Vector3(), verts = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); verts[i * 3] = v.x + at.x; verts[i * 3 + 1] = v.y + at.y; verts[i * 3 + 2] = v.z + at.z; }
      const idx: number[] = [], n = ix ? ix.count : p.count; for (let t = 0; t + 2 < n; t += 3) { const k = [0, 1, 2].map((e) => (ix ? ix.getX(t + e) : t + e)); if ((['x', 'y', 'z'] as const).every((ax, e) => k.some((q) => verts[q * 3 + e]! > clip.min[ax]) && k.some((q) => verts[q * 3 + e]! < clip.max[ax]))) idx.push(...k); }
      if (idx.length) draws(D.addStatic([], { verts, idx: Uint32Array.from(idx) } as never), name);
    };
    const { shapes = {}, ...rest } = look as { shapes?: Record<string, Drawn> } & Record<string, unknown>;
    for (const [k, q] of [...Object.entries(shapes), ...Object.entries(rest).filter(([, q]) => q && typeof (q as Drawn).build === 'function') as [string, Drawn][]]) if (q.triangles) lay(q.build(), `${c.id}/${k}`);
    for (const t of things) { t.updateMatrixWorld(true); t.traverse((o) => { const q = o as THREE.InstancedMesh; if (!q.isMesh || !q.geometry) return; const name = `${c.id}: ${q.name || q.parent?.name || t.name || 'thing'}`; if (!q.isInstancedMesh) return lay(q.geometry, name, q.matrixWorld); for (let i = 0; i < q.count; i++) { q.getMatrixAt(i, one); lay(q.geometry, name, one.premultiply(q.matrixWorld)); } }); }
  }
  for (const p of [W, D]) { p.step(); p.refreshQueries(); }
  const place = new Place(W, { solids: [], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }), from = [...spotsOf(card), ...(card.ways ?? []).map((w) => ({ x: w.at.x - Math.sin(w.facing), y: w.at.y, z: w.at.z - Math.cos(w.facing) }))], { walked } = dropsIn(card, place, nav, from), stands: Vec[] = [], had = new Set<string>(), S = +(env.STEP ?? .9);
  for (const f of walked) { const p = nav.point(f), k = [Math.round(p.x / S), Math.round(p.y / 1.2), Math.round(p.z / S)].join(); if (!had.has(k)) { had.add(k); stands.push(p); } }
  const ghosts = new Map<string, { n: number; of: number; b: Solid; from: string; p: Vec; q: Vec }>(), seenAt = new Map<string, { name: string; n: number; p: Vec; q: Vec }>(), air = new Map<string, { n: number; p: Vec }>(), key = (b: Solid): string => `${at3(b)} ${f1(b.hx)} ${f1(b.hy)} ${f1(b.hz)}`;
  for (const p of stands) {
    const fw = W.cast(p.x, p.y + .5, p.z, 0, -1, 0, 1), fd = D.cast(p.x, p.y + .5, p.z, 0, -1, 0, 1.1); if (fw && !fd) { const k = `${Math.round(p.x / 4)},${Math.round(p.y / 3)},${Math.round(p.z / 4)}`, a = air.get(k); if (a) a.n++; else air.set(k, { n: 1, p }); }
    for (let w = 0; w < WAYS; w++) {
      const dx = Math.sin(w / WAYS * 2 * Math.PI), dz = Math.cos(w / WAYS * 2 * Math.PI), hits = HIGH.map((h) => ({ h, w: W.cast(p.x, p.y + h, p.z, dx, 0, dz, FAR), d: D.cast(p.x, p.y + h, p.z, dx, 0, dz, FAR + APART) })), to = (h: number, t: number): Vec => ({ x: p.x + dx * t, y: p.y + h, z: p.z + dz * t });
      for (const { h, w: a, d } of hits) { if (!a || a.t < .05) continue; const is = whose.get(a.collider); if (!is) continue; const k = key(is.b), g = ghosts.get(k) ?? { n: 0, of: 0, ...is, p, q: to(h, a.t) }; g.of++; if ((!d || d.t > a.t + APART) && !D.holds(BY, to(h, a.t))) { if (!g.n) { g.p = p; g.q = to(h, a.t); } g.n++; } ghosts.set(k, g); }
      const bare = hits.filter(({ h, w: a, d }) => d && d.t > .1 && (!a || a.t > d.t + APART) && !W.holds(BY, to(h, d.t))); if (bare.length < 2 || Math.max(...bare.map((b) => b.d!.t)) - Math.min(...bare.map((b) => b.d!.t)) > .6) continue;
      const q = to(bare[0]!.h, bare[0]!.d!.t), name = shown.get(bare[0]!.d!.collider) ?? '?', k = `${name} ${Math.round(q.x / 2)},${Math.round(q.y / 3)},${Math.round(q.z / 2)}`, was = seenAt.get(k); if (was) was.n++; else seenAt.set(k, { name, n: 1, p, q });
    }
  }
  const G = [...ghosts.values()].filter((g) => g.n >= 3 && g.n / g.of > .4).sort((a, b) => b.n - a.n), T = [...seenAt.values()].filter((t) => t.n >= 3).sort((a, b) => b.n - a.n), A = [...air.values()].sort((a, b) => b.n - a.n);
  mkdirSync('.vite/bounds', { recursive: true }); const say = (list: readonly string[], n = +(env.ROWS ?? 60)): string => list.slice(0, n).map((l) => `  ${l}\n`).join('') + (list.length > n ? `  and ${list.length - n} more\n` : '');
  writeFileSync(`.vite/bounds/${card.id}.txt`, `${card.id}: ${stands.length} places he gets to on foot; with ${cards.map((c) => c.id).join(' ')}\nghosts ${G.length}\n${say(G.map(({ n, of, b, from: f, p, q }) => `${n} of ${of}  ${f}  ${at3(b)} half ${f1(b.hx)} ${f1(b.hy)} ${f1(b.hz)}${b.rot ? ` turn ${Math.round(2 * Math.atan2(b.rot.y, b.rot.w) * 57.3)}` : ''}  from ${at3(p)} hit ${at3(q)}`))}through ${T.length}\n${say(T.map((t) => `${t.n}  ${t.name}  at ${at3(t.q)} from ${at3(t.p)}`))}air ${A.length}\n${say(A.map((a) => `${a.n}  ${at3(a.p)}`))}`);
  expect(stands.length).toBeGreaterThan(0);
}, 600_000);
test.skipIf(tried.length)('nothing asked', () => { expect(only).toEqual([]); });
