// On a phone only a few districts stand at a time (src/zone/city/held-back.ts). What a district carries of its own, a stair, a bridge, a deck, is there only while it is in: so whoever stands on such a floor has to have its
// district in, or he falls through a stair that isn't there (between the Foundry and Black Streets 14 m, 26 December 2026: the district was measured by its box, and its stair reaches 33 m over that).
// Every floor of the net of ways is asked: what holds it up, the city or a district, and if only a district does, is it among those a phone has in there?
//
//   BAKE=1 node_modules/.bin/vitest run tests/zone/floors-on-phones.test.ts       writes anew which floors a district lays down outside its box (src/zone/city/reach/<city>.json, reach.ts): after a stair or a bridge has changed
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three/webgpu';
import { beforeAll, expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import type { TriCol } from '../../src/core/physics';
import type { Solid } from '../../src/core/place';
import { builtCity, type Packed } from '../../src/page/city-file';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { bodiesOf, hollows } from '../../src/zone/city/bodies';
import { away, CARDS, EVERY, FIRST, NEAR, settle, spread, whose, type Asked, type Box, type Card } from '../../src/zone/city/district';
import { Dress } from '../../src/zone/city/dress';
import { hallAt, Held, onFoot } from '../../src/zone/city/held-back';
import { unpackLand } from '../../src/zone/city/land';
import { carried, Needs, needs, off } from '../../src/zone/city/reach';
import { roofSolids, type RoofRow } from '../../src/zone/city/roofs';
import { undress } from '../../src/zone/city/undress';

const FLOORS = import.meta.glob<{ floors?: () => Solid[] }>('../../src/districts/*/floors.ts'), SHAPES = import.meta.glob<{ shapes?: (o: Asked) => { at?: Vec; ground?: { solids?: readonly Solid[] } } }>('../../src/districts/*/shapes.ts');
const FILE = `.vite/films/${now.file.split('/').pop()!}`, SQUARE = 4, SIDE = 140, /** x, y, z of every floor, square by square; where each square begins; and what holds each up */ grid = new Int32Array(SIDE * SIDE + 1), CITY = 'city'; let floors = new Float32Array(0), city = new Uint8Array(0); const holds = new Map<number, Set<string>>();
const square = (x: number, z: number): number => Math.min(SIDE - 1, Math.max(0, Math.floor(x / SQUARE) + SIDE / 2)) * SIDE + Math.min(SIDE - 1, Math.max(0, Math.floor(z / SQUARE) + SIDE / 2)), floor = (n: number): Vec => ({ x: floors[n * 3]!, y: floors[n * 3 + 1]!, z: floors[n * 3 + 2]! });
/** the floors it holds up: those with something of it level with them, or up to 40 cm under them */
function puts(b: Solid, from: string): void {
  if (b.edge || b.hollow) return; /* (the city only right under him: a wall beside him holds nobody) */ const by = from === CITY ? 0 : .05, s = spread(b), { x: i, y: j, z: k, w } = b.rot ?? { x: 0, y: 0, z: 0, w: 1 };
  for (let gx = Math.floor((s.x - s.hx) / SQUARE); gx <= Math.floor((s.x + s.hx) / SQUARE); gx++) for (let gz = Math.floor((s.z - s.hz) / SQUARE); gz <= Math.floor((s.z + s.hz) / SQUARE); gz++) for (let q = square(gx * SQUARE, gz * SQUARE), n = grid[q]!; n < grid[q + 1]!; n++) {
    const py = floors[n * 3 + 1]!; if (city[n] || py < s.y - s.hy || py > s.y + s.hy + .45) continue; const p = floor(n); if (p.y < s.y - s.hy || p.y > s.y + s.hy + .45) continue;
    for (const d of from === CITY ? [-.05, 0, .02, .05, .15, .25, .4] : [.02, .05, .15, .25, .4]) {
      const x = p.x - b.x, y = p.y - d - b.y, z = p.z - b.z, /* (turned back by its own turn) */ tx = 2 * (y * -k - z * -j), ty = 2 * (z * -i - x * -k), tz = 2 * (x * -j - y * -i), u = x + w * tx + (-j * tz + k * ty), v = y + w * ty + (-k * tx + i * tz), o = z + w * tz + (-i * ty + j * tx);
      if (Math.abs(u) <= b.hx + by && Math.abs(v) <= b.hy + .02 && Math.abs(o) <= b.hz + by) { if (from === CITY) city[n] = 1; else { const h = holds.get(n); if (h) h.add(from); else holds.set(n, new Set([from])); } break; }
    }
  }
}
/** and the city's bare ground, which is no boxes */
function carries({ verts: v, idx }: TriCol): void {
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const [a, b, c] = [idx[t]! * 3, idx[t + 1]! * 3, idx[t + 2]! * 3] as const, ax = v[a]!, az = v[a + 2]!, bx = v[b]! - ax, bz = v[b + 2]! - az, cx = v[c]! - ax, cz = v[c + 2]! - az, turns = bx * cz - bz * cx; if (Math.abs(turns) < 1e-9) continue;
    const x0 = ax + Math.min(0, bx, cx), x1 = ax + Math.max(0, bx, cx), z0 = az + Math.min(0, bz, cz), z1 = az + Math.max(0, bz, cz);
    for (let gx = Math.floor(x0 / SQUARE); gx <= Math.floor(x1 / SQUARE); gx++) for (let gz = Math.floor(z0 / SQUARE); gz <= Math.floor(z1 / SQUARE); gz++) for (let q = square(gx * SQUARE, gz * SQUARE), n = grid[q]!; n < grid[q + 1]!; n++) {
      if (city[n]) continue; const x = floors[n * 3]! - ax, z = floors[n * 3 + 2]! - az, i = (x * cz - z * cx) / turns, j = (bx * z - bz * x) / turns; if (i < -1e-3 || j < -1e-3 || i + j > 1.001) continue;
      const y = v[a + 1]! + i * (v[b + 1]! - v[a + 1]!) + j * (v[c + 1]! - v[a + 1]!); if (floors[n * 3 + 1]! - y > -.05 && floors[n * 3 + 1]! - y < .45) city[n] = 1;
    }
  }
}
beforeAll(async () => {
  if (!existsSync(FILE)) throw new Error(`${FILE} is missing: this test says nothing without the city`);
  settle(() => false); const ways = new Ways(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${now.city}.ways`))).buffer), nav = new TileNav();
  const each = (f: (p: Vec) => void): void => { for (const id of ways.ids) { const tile = ways.tile(id); if (!tile) continue; nav.put(id, tile); for (let i = 0; i < tile.cm.length; i++) f(nav.point(nav.code(id, i))); nav.drop(id); } };
  each((p) => { grid[square(p.x, p.z) + 1]!++; }); for (let q = 0; q < SIDE * SIDE; q++) grid[q + 1]! += grid[q]!; const next = grid.slice(), many = grid[SIDE * SIDE]!; floors = new Float32Array(many * 3); city = new Uint8Array(many); each((p) => { floors.set([p.x, p.y, p.z], next[square(p.x, p.z)]!++ * 3); });
  const file = JSON.parse(gunzipSync(readFileSync(FILE)).toString()) as Packed; undress(file);
  for (const b of hollows([...builtCity(file, places as never).geo.solids as Solid[], ...roofSolids(JSON.parse(readFileSync(`src/zone/city/roofs/${now.city}.json`, 'utf8')) as RoofRow[], file.palette, EVERY)])) puts(b, CITY);
  for (const [, tris] of unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer)) carries(tris);
  for (const c of CARDS) {
    const l: Solid[] = [...await bodiesOf(c.id), ...(await FLOORS[`../../src/districts/${c.id}/floors.ts`]?.())?.floors?.() ?? []], d = (await SHAPES[`../../src/districts/${c.id}/shapes.ts`]?.())?.shapes?.({ phone: true }), { x, y, z } = d?.at ?? { x: 0, y: 0, z: 0 };
    for (const b of d?.ground?.solids ?? []) l.push({ ...b, x: b.x + x, y: b.y + y, z: b.z + z }); for (const b of l) puts(b, c.id);
  }
}, 900_000);

const eyeOf = (p: Vec): Vec => ({ x: p.x, y: p.y + 1.7, z: p.z }), volume = ({ min, max }: Box): number => (max.x - min.x + 1) * (max.y - min.y + 1) * (max.z - min.z + 1), round = (a: Box, b: Box): Box => ({ min: { x: Math.min(a.min.x, b.min.x), y: Math.min(a.min.y, b.min.y), z: Math.min(a.min.z, b.min.z) }, max: { x: Math.max(a.max.x, b.max.x), y: Math.max(a.max.y, b.max.y), z: Math.max(a.max.z, b.max.z) } });
/** as few boxes as hold these floors without much empty air: of a stair one for each few metres */
function boxes(at: readonly Vec[]): Box[] {
  const by = new Map<string, Box>(); for (const p of at) { const k = [p.x, p.y, p.z].map((v) => Math.floor(v / 4)).join(), one = { min: { ...p }, max: { ...p } }, was = by.get(k); by.set(k, was ? round(was, one) : one); }
  const l = [...by.values()]; for (let more = true; more;) { more = false; for (let i = 0; i < l.length; i++) for (let k = l.length - 1; k > i; k--) { const both = round(l[i]!, l[k]!); if (volume(both) <= 1.25 * (volume(l[i]!) + volume(l[k]!))) { l[i] = both; l.splice(k, 1); more = true; } } } return l;
}
test.runIf(process.env.BAKE)('which floors a district lays down outside its box', () => {
  const by = new Map<string, Vec[]>(); holds.forEach((h, n) => { if (city[n]) return; const p = floor(n), own = whose(p, null)?.id; if (own !== undefined && h.has(own)) return; for (const id of h) { const l = by.get(id); if (l) l.push(p); else by.set(id, [p]); } });
  const f = (v: number): number => Math.floor(v * 10) / 10, c = (v: number): number => Math.ceil(v * 10) / 10, rows = [...by].sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, l]) => `  "${id}": [${boxes(l).map(({ min, max }) => JSON.stringify([f(min.x), f(min.y), f(min.z), c(max.x), c(max.y + 2), c(max.z)])).join(', ')}]`);
  writeFileSync(`src/zone/city/reach/${now.city}.json`, `{\n${rows.join(',\n')}\n}\n`);
});

/** Who doesn't stand there on a phone. `full`: all the others round him are in already, as when he comes on foot, and count as nearer for it; or else nobody is in yet, as when he is put there */
function missing(eye: Vec, his: ReadonlySet<string>, full: boolean): Set<string> {
  const hall = new Set(hallAt(CARDS, eye, null)?.closed?.hides), now_ = needs(CARDS, { ...eye, y: eye.y - 1.7 }, null), l = CARDS.flatMap((c) => { const d = now_.has(c.id) ? 0 : off(eye, c); return hall.has(c.id) || d > NEAR ? [] : [{ id: c.id, d, t: onFoot(c, eye).d / 4, own: now_.has(c.id), in: full && !his.has(c.id) }]; }), o = new Held().out(l, 0); for (const c of CARDS) if (!l.some((n) => n.id === c.id)) o.add(c.id); return o;
}
test.skipIf(process.env.BAKE)('on a phone every floor that only a district holds up is there when he stands on it', () => {
  const bad = new Map<string, { n: number; at: Vec }>();
  holds.forEach((h, n) => { if (city[n]) return; const p = floor(n), eye = eyeOf(p); for (const full of [false, true]) { const o = missing(eye, h, full); if ([...h].some((id) => !o.has(id))) continue; const k = [...h].join(' and '), b = bad.get(k); if (b) b.n++; else bad.set(k, { n: 1, at: p }); return; } });
  expect([...bad].map(([id, { n, at }]) => `${id}: ${n} floors, one at ${at.x.toFixed(1)}, ${at.y.toFixed(1)}, ${at.z.toFixed(1)}`)).toEqual([]);
});
test('and so it is all the way on a ride', () => {
  for (const c of CARDS) for (const [a, b] of c.rides ?? []) for (let k = 0; k <= 1; k += .02) { const p = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; expect([...missing(eyeOf(p), new Set([c.id]), true)], `${c.id}, ${Math.round(k * 100)} % of the way`).not.toContain(c.id); }
});
test('where the arrow leads him next the floor comes before he does', () => {
  const c = CARDS.find((x) => x.id === 'black-streets')!, stair = carried(c)[0]!, on = { x: (stair.min.x + stair.max.x) / 2, y: stair.min.y, z: (stair.min.z + stair.max.z) / 2 }, from = { ...on, x: on.x - 20 };
  expect(needs(CARDS, from, null).has(c.id)).toBe(false); expect(needs(CARDS, from, on).has(c.id)).toBe(true); expect(needs(CARDS, { ...on, x: on.x - 60 }, on).has(c.id)).toBe(false);
});
test('whoever rides keeps the district whose cage it is until he is off, wherever it goes', () => {
  const c = CARDS.find((x) => x.id === 'tower-lift')!, [foot] = c.rides![0]!, far = { x: foot.x + 40, y: foot.y + 60, z: foot.z + 40 }, n = new Needs(); expect(needs(CARDS, far, null).has(c.id)).toBe(false);
  expect(n.now(CARDS, foot, null, c.id).has(c.id)).toBe(true); expect(n.now(CARDS, far, null, c.id).has(c.id)).toBe(true); expect(n.now(CARDS, far, null, null).has(c.id)).toBe(false);
});
/** as much of the dress as is needed to ask who is held back */
const dressed = (o: object): { to: Vec | null; seconds: number; away: Set<string>; heldBack(e: Vec): void; arrives(e: Vec): void } => Object.assign(Object.create(Dress.prototype) as object, { cards: CARDS, all: new Map(), needs: new Set(), under: new Needs(), hall: null, away: new Set(), bytes: new Map(), weighedAt: new Map(), held: new Held(), files: { tick() {} }, heads: { x: 0, z: 0 }, stood: null, on: null, seconds: 5, till: 60, dark: false, to: null, busy: true, ...o }) as never;
const TOP = { x: -42, y: 250.1, z: 155.5 }, BESIDE_IT = { x: -42, y: 251.7, z: 142.5 }, city_ = (phone: boolean, covered = (): boolean => false): object => ({ phone, covered, camera: new THREE.PerspectiveCamera(), game: () => null });
test('put somewhere near on a phone, whoever carries that floor stays until he is there', () => {
  const d = dressed({ to: TOP, all: new Map([['lantern-hoist', 'comes']]), city: city_(true) }); d.arrives(BESIDE_IT); expect(d.to, '13 m off').toBe(TOP); d.heldBack(BESIDE_IT); expect(d.away.has('lantern-hoist')).toBe(false); expect(CARDS.filter((c) => !d.away.has(c.id) && off(BESIDE_IT, c) < NEAR && !/gates|skyline/.test(c.id)).length, 'and not everybody else comes').toBeLessThan(6);
  d.arrives(eyeOf(TOP)); expect(d.to).toBeNull(); d.heldBack(eyeOf(TOP)); expect(d.away.has('lantern-hoist')).toBe(false);
});
test('while the city is made ready somewhere ahead and he plays on, whoever carries his own floor comes all the same', () => {
  const foot = { x: -57, y: 62.7, z: 114.6 }, d = dressed({ to: TOP, city: city_(true) }), under = dressed({ to: TOP, city: city_(true, () => true) }); expect(needs(CARDS, foot, null).has('black-streets')).toBe(true);
  d.arrives(eyeOf(foot)); expect(d.to, 'nobody covers it, and he is 190 m off').toBe(TOP); d.heldBack(eyeOf(foot)); expect(d.away.has('black-streets'), 'on the stair').toBe(false); expect(d.away.has('lantern-hoist'), 'where he will be').toBe(false);
  under.heldBack(eyeOf(foot)); expect(under.away.has('black-streets'), 'under the cover only where he will be').toBe(true); expect(under.away.has('lantern-hoist')).toBe(false);
});
test('and what he leaves behind meanwhile goes as ever, but for what stands by that place', () => {
  const eye = eyeOf({ x: -57, y: 62.7, z: 114.6 }), all = new Map(CARDS.map((c) => [c.id, 'comes'])), away_ = (to: Vec | null): Set<string> => { const d = dressed({ to, all, city: city_(true) }); d.heldBack(eye); return d.away; }, near = (id: string): boolean => off(TOP, CARDS.find((c) => c.id === id)!) < FIRST;
  const plays = [...away_(null)].filter((id) => !near(id)), waits = away_(TOP); expect(plays.length).toBeGreaterThan(3); expect(plays.filter((id) => !waits.has(id))).toEqual([]); expect([...waits].filter(near)).toEqual([]);
});
test('nor is a floor missing under him anywhere while the next place is made ready', () => {
  const missing = new Map<string, number>(); let asked = 0, k = 0; for (const [n, h] of holds) { if (city[n] || k++ % 20) continue; asked++; const e = eyeOf(floor(n)), d = dressed({ to: TOP, city: city_(true) }); d.heldBack(e); if ([...h].every((id) => d.away.has(id))) { const id = [...h].join(' or '); missing.set(id, (missing.get(id) ?? 0) + 1); } }
  expect(asked).toBeGreaterThan(5000); expect([...missing].map(([id, n]) => `${id}: ${n} of the floors asked`)).toEqual([]);
}, 300_000);
test('he has arrived as well once the cover has gone, or after a minute; a computer goes by 90 m as ever', () => {
  let dark = true; const d = dressed({ to: TOP, city: city_(true, () => dark) }); d.arrives(BESIDE_IT); expect(d.to).toBe(TOP); dark = false; d.arrives(BESIDE_IT); expect(d.to).toBeNull();
  const late = dressed({ to: TOP, seconds: 61, city: city_(true) }); late.arrives(BESIDE_IT); expect(late.to).toBeNull(); const desk = dressed({ to: TOP, city: city_(false) }); desk.arrives(BESIDE_IT); expect(desk.to).toBeNull();
});
