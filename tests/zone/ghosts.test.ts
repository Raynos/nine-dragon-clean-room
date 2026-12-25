// Solid but not drawn: what a district hides of the city (`covers`) without drawing anything in its place, so that he runs into nothing.
//
//   CITY=<the city's file, .city.gz> ONLY=<id>,<id> node_modules/.bin/vitest run tests/zone/ghosts.test.ts      some 20 seconds a district
//
// Without CITY it is left out. It names only what is in his way: 0.3 to 2 m over a floor, within 1.5 m of it, that he gets to on foot
// or by dropping from any spot of the card. A roof that only an iron or a line leads to counts when the card has a spot on it. FAR=1 names the rest as well.
// What is under 1 m high it never names: a sign or an awning at the height of his head has to be found by walking. The floors are the city's own, felt before: what a district
// lays or sets up itself (a stair, an unseen wall) it doesn't know.
// What it names goes by a box in the card's `unpainted` (src/zone/city/district.ts); then the floors are felt anew (tools/zone/ways.mjs). Look there first.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three/webgpu';
import { beforeAll, expect, it, vi } from 'vitest';
import now from '../../pages/city/now.json';
import type { Packed } from '../../src/page/city-file';
import { drawnOf } from '../../src/page/drawn';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { LINE } from '../../src/ways/tiles';
import { isUnseen } from '../../src/zone/city/bodies';
import { EVERY, inside, looksOf, spread } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';

vi.mock('../../src/look/pictures', () => ({ compressed: async () => new THREE.Texture(), pictureAt: async () => new THREE.Texture() }));
const { CITY, ONLY, FAR } = process.env, file = CITY ? JSON.parse(gunzipSync(readFileSync(CITY)).toString()) as Packed : null; if (file) undress(file, EVERY);
const nav = new TileNav(), metre = (x: number, z: number): number => (Math.floor(x) + 2048) * 4096 + Math.floor(z) + 2048;
/** Looked at in the page on 25 December 2026, and no ghosts: he stops at a brown board that one sees, or something that one sees stands before it wherever he can get to */
const LOOKED = ([[-126.5, 270.4, -188, 'board'], [-126.5, 289.1, -188, 'board'], [-126.5, 307.9, -188, 'board'], [-83.6, 199.1, -182.7, 'board'], [-83.6, 216.6, -182.7, 'board'], [-194.7, 96.3, 183.1, 'board'], [-129.5, 185.6, -32.9, 'behind a wall'], [-129.5, 203.1, -32.9, 'behind a wall'], [-129.5, 220.6, -32.9, 'behind a wall'], [-232.3, 451.7, -102.3, 'behind a house front']] as const);
beforeAll(() => {
  if (!file) return; const f = gunzipSync(readFileSync(`src/zone/city/ways/${now.city}.ways`)), ways = new Ways(new Uint8Array(f).buffer);
  for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
  // (a look is loaded whole, as in the game, or what comes out of the art catalogues would be missing. Its shapes come off the disk; what it paints is nothing here)
  const web = globalThis.fetch, nothing: unknown = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator || k === 'then' ? undefined : nothing), apply: () => nothing, set: () => true });
  const canvas = (): unknown => ({ width: 4, height: 4, style: {}, getContext: () => nothing, addEventListener: () => {} });
  vi.stubGlobal('Image', class { width = 4; height = 4; onload?: () => void; set src(_: string) { queueMicrotask(() => this.onload?.()); } addEventListener(on: string, g: () => void): void { if (on === 'load') queueMicrotask(g); } async decode(): Promise<void> {} });
  vi.stubGlobal('addEventListener', () => {}); vi.stubGlobal('document', { createElement: canvas, createElementNS: canvas, addEventListener: () => {}, fonts: { load: async () => [], ready: Promise.resolve(), add: () => {} } });
  vi.stubGlobal('fetch', async (what: string | URL | Request, how?: RequestInit) => { const at = String(what instanceof Request ? what.url : what); return at.startsWith('/') ? new Response(readFileSync(`.${at.split('?')[0]!}`)) : web(what, how); });
  vi.spyOn(THREE.ImageLoader.prototype, 'load').mockImplementation((_, done) => { const c = canvas() as HTMLImageElement; done?.(c); return c; });
}, 60_000);
/** The floors he gets to from the spots of a card, by the metre: how high they lie there */
function floorsFrom(spots: readonly { x: number; y: number; z: number }[]): Map<number, number[]> {
  const out = new Map<number, number[]>(), seen = new Set<number>(), next: number[] = [], meet = (f: number): void => { if (f >= 0 && !seen.has(f)) { seen.add(f); next.push(f); } };
  for (const p of spots) meet(nav.nearestId(p, 2.5));
  for (let f = next.pop(); f !== undefined; f = next.pop()) {
    const p = nav.point(f), k = metre(p.x, p.z), had = out.get(k); if (!had) out.set(k, [p.y]); else if (!had.some((y) => Math.abs(y - p.y) < 0.2)) had.push(p.y);
    for (const g of nav.beside(f)) meet(g);
    const { t, dropAt } = nav.at(f); for (const d of dropAt.get(f - nav.code(nav.where(f).cell, 0)) ?? []) meet(nav.floor(t.drops[d + 1]! % LINE, Math.floor(t.drops[d + 1]! / LINE), t.drops[d + 2]! / 100, 0.5));
  }
  return out;
}
interface Drawn { triangles: number; build(): THREE.BufferGeometry }
/** m: how finely it looks */
const S = 0.4, key = (x: number, y: number, z: number): number => ((Math.floor(x / S) + 2048) * 4096 + Math.floor(z / S) + 2048) * 2048 + Math.floor(y / S);
it.skipIf(!file).each(EVERY.filter((c) => c.covers?.length && (!ONLY || ONLY.split(',').includes(c.id))).map((c) => c.id))('leaves nothing solid that nobody sees: %s', async (id) => {
  const card = EVERY.find((c) => c.id === id)!, covers = card.covers ?? [], out: string[] = [], full = new Set<number>(), one = new THREE.Matrix4();
  /** what a district draws of its own */ const draws = async (whose: string): Promise<void> => {
  const made = await looksOf(whose, { phone: false, done: () => true }), { x: ox, y: oy, z: oz } = made.at ?? { x: 0, y: 0, z: 0 };
  const lay = (g: THREE.BufferGeometry, m?: THREE.Matrix4): void => {
    const p = g.getAttribute('position'), ix = g.index, e = m?.elements; if (!p) return; const at = (i: number): [number, number, number] => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); return e ? [e[0]! * x + e[4]! * y + e[8]! * z + e[12]! + ox, e[1]! * x + e[5]! * y + e[9]! * z + e[13]! + oy, e[2]! * x + e[6]! * y + e[10]! * z + e[14]! + oz] : [x + ox, y + oy, z + oz]; };
    for (let t = 0, all = ix ? ix.count : p.count; t + 2 < all; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => at(ix ? ix.getX(t + k) : t + k)) as [number, number, number][]; const long = Math.max(Math.hypot(b![0] - a![0], b![1] - a![1], b![2] - a![2]), Math.hypot(c![0] - a![0], c![1] - a![1], c![2] - a![2]), Math.hypot(c![0] - b![0], c![1] - b![1], c![2] - b![2])), k = Math.min(200, Math.max(1, Math.ceil(long / S)));
      for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) { const p1 = u / k, p2 = v / k, p0 = 1 - p1 - p2; full.add(key(a![0] * p0 + b![0] * p1 + c![0] * p2, a![1] * p0 + b![1] * p1 + c![1] * p2, a![2] * p0 + b![2] * p1 + c![2] * p2)); } }
  };
  const shapes = [...Object.values(made.look?.shapes ?? {}), ...Object.entries(made.look ?? {}).flatMap(([k, v]) => (k !== 'shapes' && v && typeof (v as Drawn).build === 'function' ? [v as Drawn] : []))]; for (const s of shapes) if (s.triangles) lay(s.build());
  for (const t of made.things ?? []) { t.updateMatrixWorld(true); t.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh || !q.geometry) return; const many = o as THREE.InstancedMesh; if (!many.isInstancedMesh) return lay(q.geometry, q.matrixWorld); for (let i = 0; i < many.count; i++) { many.getMatrixAt(i, one); lay(q.geometry, one.premultiply(q.matrixWorld)); } }); }
  };
  await draws(id);
  const floors = floorsFrom(Object.values(card.spots).map((q) => q.at)); if (process.env.SAYS) console.log(id, 'square metres he gets to:', floors.size);
  /** in his way: how high over a floor beside it */
  const inWay = (b: ReturnType<typeof spread>): boolean => { const lo = b.y - b.hy, hi = b.y + b.hy; for (let x = Math.floor(b.x - b.hx - 1.5); x <= b.x + b.hx + 1.5; x++) for (let z = Math.floor(b.z - b.hz - 1.5); z <= b.z + b.hz + 1.5; z++) for (const y of floors.get(metre(x, z)) ?? []) if (hi > y + 0.3 && lo < y + 2) return true; return false; };
  const drawn = (x: number, y: number, z: number): boolean => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) if (full.has(key(x + i * S, y + j * S, z + k * S))) return true; return false; };
  const asked = new Set<string>();
  for (const r of file!.drawn.rows) {
    if (r[9] !== 1 || r[4]! < 1 || isUnseen({ x: r[0]!, y: r[1]!, z: r[2]! }) || LOOKED.some(([x, y, z]) => Math.hypot(r[0]! - x, r[1]! - y, r[2]! - z) < .15)) continue; const a = (r[6]! * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), solid = drawnOf({ city: '', counts: { rows: 1, bars: 0 }, rows: [r as number[]], bars: [] } as never).solids[0]; if (!solid || !covers.some((b) => inside(spread(solid), b)) || !(FAR || inWay(spread(solid)))) continue;
    const share = (): number => {
      let all = 0, seen = 0; for (const [u, w, long] of [[0, 1, r[3]!], [0, -1, r[3]!], [1, 0, r[5]!], [-1, 0, r[5]!]] as const) for (let q = 0.25; q < long; q += 0.5) for (let y = 0.3; y < Math.min(2, r[4]!); y += 0.4) { const t = q - long / 2, lx = u ? (u * r[3]!) / 2 : t, lz = w ? (w * r[5]!) / 2 : t; all++; if (drawn(r[0]! + lx * c + lz * s, r[1]! - r[4]! / 2 + y, r[2]! - lx * s + lz * c)) seen++; }
      return all ? seen / all : 1;
    };
    // (what a neighbour hides as well may be drawn by the neighbour: a wall between two districts, a sign on the road that goes on)
    let part = share(); if (part < 0.34) { for (const c of EVERY) if (c.id !== id && !asked.has(c.id) && c.covers?.some((b) => inside(spread(solid), b))) { asked.add(c.id); await draws(c.id); } part = share(); }
    /* (a bay half sunk in a wall that is drawn has 39 % and more, a board a step behind the city's own 34.7; what stood in his way on Kitchen Line had 32 at most) */ if (part < 0.34) out.push(`${[r[0], r[1], r[2]].map((v) => v!.toFixed(1)).join(', ')}  ${r[3]!.toFixed(1)} x ${r[4]!.toFixed(1)} x ${r[5]!.toFixed(1)} m, ${Math.round(part * 100)} % drawn`);
  }
  expect(out).toEqual([]);
}, 100_000);
