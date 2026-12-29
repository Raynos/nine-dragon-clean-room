// Lays out all that moves in the city by itself, once and by a rule: what flies, hangs, turns, drips and smokes, each with where it comes from and where it goes. It is
// drawn by ./moving.ts out of the rows this writes (tools/zone/moving.mjs). Every way is felt in the city's air (./air.ts), with the districts' own walls in it, so nothing goes through a house;
// none comes near a line that carries him (`keeps`), nor lower over a street than a tall man with his hat.
import { ARCH, FREE, HOT, SCREENS, STREET, TITLE } from './by-hand';
import places from '../../pages/city/places.json';
import now from '../../pages/city/now.json';
import type { Ride } from '../core/rides';
import { Physics } from '../core/physics';
import { hash2 } from '../core/rng';
import { builtCity, waterOf, type Packed } from '../page/city-file';
import { bodyOf, type Row } from '../zone/city/bodies';
import { EVERY, type Box } from '../zone/city/district';
import type { Drawn, Shapes } from '../zone/city/shapes';
import { lightAt, stairLamps } from '../zone/city/stair-lamps';
import { undress } from '../zone/city/undress';
import type { Land } from '../zone/city/land';
import { Air, even, lengthOf, type P3, type Stone, sharpest } from './air';
import { tieAcross, wallFixings } from './clotheslines';
import type { Rows } from './rows';
import { clears, mixes } from './screen-places';

const RAD = Math.PI / 180, SHAPES = import.meta.glob<Shapes>('../districts/*/shapes.ts', { eager: true, import: 'shapes' }), BODIES = import.meta.glob<readonly Row[]>('../zone/city/bodies/*/*.json', { eager: true, import: 'default' }), RIDES = import.meta.glob<Record<string, unknown>>('../districts/*/ride.ts', { eager: true });
type Wall = Stone & { own: boolean };
/** m over a floor that he can walk on: nothing hangs or flies lower there */ export const OVER = 2.5;
/** The lines that carry him, and what a mission does in the air: boxes nothing of ours goes into */
const FIXED: readonly Box[] = [
  { min: { x: -30, y: 232, z: -250 }, max: { x: 14, y: 272, z: 96 } } /* the cable cars of mission 1 */, { min: { x: -250, y: 275, z: -7 }, max: { x: 250, y: 288, z: 6 } } /* the railway */,
  { min: { x: -3.6, y: 40, z: -1.6 }, max: { x: 7.6, y: 235, z: 9.6 } } /* Mrs Yiu's lift, and its counterweight */,
];
/** Where most is seen, and so has most: the drop in The Well with its rings, and the square with the air before it */
const FIRST = [([x, y, z]: P3): boolean => y > 60 && y < 236 && Math.hypot(x - 2, z - 4) < 50, ([x, y, z]: P3): boolean => y > 236 && y < 330 && x > -75 && x < 85 && z > 20 && z < 175, /* (the ring street over The Well's drop, where he walks most) */ ([x, y, z]: P3): boolean => y > 193 && y < 206 && Math.hypot(x - 2, z - 4) < 58] as const;
const inBox = ([x, y, z]: P3, { min, max }: Box, r = 0): boolean => x > min.x - r && x < max.x + r && y > min.y - r && y < max.y + r && z > min.z - r && z < max.z + r;
/** degrees from one leg of a round to the next, at most: nothing turns round on the spot */ const BENDS = 34;
/** the middle of a drone over the floor its plate stands on, when it has set down */ export const SITS = .78;
export interface Laid { rows: Rows; said: string[] }
type Says = (s: string) => void; const talks = (said: string[]): Says => { const t0 = performance.now(); return (s) => { const l = `${((performance.now() - t0) / 1000).toFixed(0)} s: ${s}`; said.push(l); console.log(l); }; };
/** what the city is made of, as far as whatever flies or hangs has to know */
export interface Felt { far: Uint8Array; city: Wall[]; own: Wall[]; covered: Box[]; /** what the city draws on its walls: middle, size, yaw in degrees */ drawn: readonly (readonly number[])[]; /** the lamps of the districts and of the landings: where, and m that its light is good for */ lamps: readonly (readonly [number, number, number, number])[] }
export async function lays(file: Packed, land: Land): Promise<Laid> { const felt = await feels(file, land), laid = laysIn(felt.felt); return { rows: laid.rows, said: [...felt.said, ...laid.said] }; }
export function lampsOf(file: Packed): Felt['lamps'] {
  const all = EVERY.filter((c) => c.open).flatMap(({ id }) => { try { const s = SHAPES[`../districts/${id}/shapes.ts`]?.({ phone: false }) as Drawn | undefined, { x, y, z } = s?.at ?? { x: 0, y: 0, z: 0 }; return (s?.lamps ?? []).filter((l) => !l.spare).map((l) => ({ ...l, at: [l.at[0] + x, l.at[1] + y, l.at[2] + z] as P3 })); } catch { return []; } });
  return [...all, ...stairLamps(file.city.pieces, EVERY.flatMap((c) => c.covers ?? [])).map(lightAt)].map(({ at, reach, power, colour }) => [at[0], at[1], at[2], Math.min(5, reach * .5, Math.sqrt(power * Math.max(...colour)) * 1.6)] as const);
}
export async function feels(file: Packed, land: Land): Promise<{ felt: Felt; said: string[] }> {
  const said: string[] = [], says = talks(said);
  const waters = waterOf(file); undress(file, EVERY); const covered = EVERY.flatMap((c) => (c.open ? c.covers ?? [] : [])), city: Wall[] = builtCity(file, places).geo.solids.map((b) => ({ ...b, own: false }));
  const own: Wall[] = EVERY.filter((c) => c.open).flatMap(({ id }) => { try { const s = SHAPES[`../districts/${id}/shapes.ts`]?.({ phone: false }) as Drawn | undefined; if (!s) return []; const { x, y, z } = s.at ?? { x: 0, y: 0, z: 0 }; return s.ground.solids.filter((b) => !b.edge).map((b) => ({ ...b, x: b.x + x, y: b.y + y, z: b.z + z, own: true })); } catch (e) { says(`${id} gave no walls: ${String(e)}`); return []; } });
  const bodies = Object.entries(BODIES).filter(([f]) => f.includes(`/${now.city}/`)).flatMap(([, rows]) => rows.map(bodyOf)); says(`${city.length} solids of the city, ${own.length} of its districts, ${bodies.length} bodies`);
  const air = new Air(); air.fill(city); air.fill(own); air.fill(bodies);
  // (the rock is a skin of triangles: each is laid in by points half a metre apart)
  for (const { verts, idx } of land.values()) for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i]! * 3, idx[i + 1]! * 3, idx[i + 2]! * 3], u = [0, 1, 2].map((k) => verts[b + k]! - verts[a + k]!), v = [0, 1, 2].map((k) => verts[c + k]! - verts[a + k]!), n = Math.max(1, Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...v)) / .5)); for (let p = 0; p <= n; p++) for (let q = 0; p + q <= n; q++) { const k = Air.at(verts[a]! + (u[0]! * p + v[0]! * q) / n, verts[a + 1]! + (u[1]! * p + v[1]! * q) / n, verts[a + 2]! + (u[2]! * p + v[2]! * q) / n); if (k >= 0) air.far[k] = 0; } }
  for (const w of waters) { const [x, y, z] = w.c as [number, number, number], [hx, hy, hz] = w.half as [number, number, number], a = ((w as { yaw?: number }).yaw ?? 0) * RAD; air.fill([{ x, y, z, hx, hy, hz, rot: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }]); }
  // the lines that carry him
  const phys = await Physics.create(), lines: P3[][] = []; for (const [f, m] of Object.entries(RIDES)) for (const make of Object.values(m)) if (typeof make === 'function' && /^make\d*$/.test(make.name)) try { const r = (make as (p: Physics) => Ride)(phys), s = r.track as unknown as { length: number; at(s: number): { x: number; y: number; z: number } }; lines.push(Array.from({ length: Math.ceil(s.length) + 1 }, (_, i) => { const p = s.at(Math.min(i, s.length)); return [p.x, p.y, p.z] as P3; })); } catch (e) { says(`${f}: no line, ${String(e)}`); }
  for (const l of lines) air.fill(l.map(([x, y, z]) => ({ x, y: y + 2, z, hx: 2.6, hy: 3.4, hz: 2.6 })), 0); air.fill(FIXED.map(({ min, max }) => ({ x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2, hx: (max.x - min.x) / 2, hy: (max.y - min.y) / 2, hz: (max.z - min.z) / 2 })), 0); says(`${lines.length} lines that carry him`);
  // what no air reaches from over the city is inside of something
  { const seen = new Uint8Array(air.far.length), next = [Air.at(60, 470, 60)]; seen[next[0]!] = 1; while (next.length) { const i = next.pop()!; for (const d of [1, -1, 500, -500, 250000, -250000]) { const k = i + d; if (k < 0 || k >= seen.length || seen[k] || !air.far[k]) continue; if ((d === 1 && k % 500 === 0) || (d === -1 && i % 500 === 0)) continue; seen[k] = 1; next.push(k); } } for (let i = 0; i < seen.length; i++) if (!seen[i]) air.far[i] = 0; }
  air.measures(); { let n = 0; for (let i = 0; i < air.far.length; i += 97) if (air.far[i]) n++; says(`${(n / (air.far.length / 97) * 100).toFixed(0)} % of the cube is open air`); }
  return { felt: { far: air.far, city, own, covered, drawn: (file as unknown as { drawn: { rows: number[][] } }).drawn.rows, lamps: lampsOf(file) }, said };
}
/** The craft that are steered through where most is seen: a large one and small ones round the drop, and small ones over the square; and what their lamps light on the walls */
const dm = (v: number): number => Math.round(v * 10), flat = (p: readonly P3[]): number[] => p.flatMap((q) => q.map(dm));
export function steered(air: Air, says: (s: string) => void): { grand: number[][]; barges: number[][]; sides: number[][] } {
  /** A round about a middle: at each of 48 bearings as near or far, as high or low as leaves it the most air, and never far from where it was a bearing before. null: there is none */
  const ring = ([cx, cy, cz]: P3, near: number, far: number, tall: number, r: number, /** heights that are taken */ taken: readonly number[] = []): P3[] | null => {
    const N = 48, RS = Math.floor(far - near) + 1, HS = tall + 1, S = RS * HS, at = (k: number, q: number): P3 => { const w = k / N * 2 * Math.PI, d = near + q % RS; return [cx + Math.cos(w) * d, cy + Math.floor(q / RS) - tall / 2, cz + Math.sin(w) * d]; };
    const free = Array.from({ length: N }, (_, k) => Float32Array.from({ length: S }, (_, q) => { const p = at(k, q), c = air.clear(...p); return c < r || taken.some((y) => Math.abs(y - p[1]) < 9) ? -1 : Math.min(c, r + 3); }));
    const starts = Array.from({ length: S }, (_, q) => q).filter((q) => free[0]![q]! > 0).sort((a, b) => free[0]![b]! - free[0]![a]!).slice(0, 36); let best = -1, way: number[] = [];
    for (const s0 of starts) {
      let sum = new Float32Array(S).fill(-1); sum[s0] = free[0]![s0]!; const from: Int32Array[] = [];
      for (let k = 1; k <= N; k++) { const next = new Float32Array(S).fill(-1), by = new Int32Array(S); for (let q = 0; q < S; q++) { const c = free[k % N]![q]!; if (c < 0) continue; const a = q % RS, b = Math.floor(q / RS); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const x = a + i, y = b + j; if (x < 0 || y < 0 || x >= RS || y >= HS) continue; const o = y * RS + x, v = sum[o]!; if (v >= 0 && v + c - (Math.abs(i) + Math.abs(j)) * .6 > next[q]!) { next[q] = v + c - (Math.abs(i) + Math.abs(j)) * .6; by[q] = o; } } } sum = next; from.push(by); }
      if (sum[s0]! > best) { best = sum[s0]!; way = []; let q = s0; for (let k = N; k > 0; k--) { q = from[k - 1]![q]!; way.unshift(q); } }
    }
    return way.length ? way.map((q, k) => at(k, q)) : null;
  };
  const rings: P3[][] = []; const lays = (mid: P3, near: number, far: number, tall: number, r: number): number[] | null => { const w = ring(mid, near, far, tall, r, rings.map((o) => o.reduce((n, p) => n + p[1], 0) / o.length)); if (!w) return null; /* (from wall to wall it may be a metre less while the corners are taken off) */ const o = air.smooth(w, r - 1, 48, true); if (sharpest(o) > BENDS) { says(`a round at ${mid[1]} m turns by ${sharpest(o).toFixed(0)} degrees: left out`); return null; } rings.push(o); return flat(o); }, found = (l: readonly (number[] | null)[]): number[][] => l.flatMap((r) => (r ? [r] : []));
  // the large one goes to and fro on the far side of the drop, as one sees it from the stair that comes up from the ring at 120 m: from one mooring to the other in a bow round the lift's shaft; the small ones over and under it, and over the square
  const bow = [135, 136, 137, 138].flatMap((y) => [15, 16, 17, 18, 19, 20].map((r) => { const p = Array.from({ length: 24 }, (_, i): P3 => { const w = (245 + 125 * i / 23) * Math.PI / 180; return [2 + Math.cos(w) * r, y, 2 + Math.sin(w) * r]; }); return { p, c: Math.min(...p.map((q) => air.clear(...q))) }; })).sort((a, b) => b.c - a.c)[0]!, grand = bow.c >= 6 ? [flat(bow.p)] : [], barges = found([lays([2, 115, 4], 12, 27, 8, 3), lays([2, 176, 4], 12, 28, 18, 3), lays([2, 158, 4], 12, 28, 14, 3)]); rings.length = 0;
  /* (none over the square: the one over the great arch is enough there) */ says(`${grand.length} large one in the drop, ${barges.length} small ones there`);
  // what their lamps light on the walls they pass; where a wall ends or leaps back, nothing
  const beside = (row: readonly number[]): number[] => { const n = row.length / 3, at = (i: number): P3 => { const k = ((i + n) % n) * 3; return [row[k]! / 10, row[k + 1]! / 10, row[k + 2]! / 10]; }, raw = [1, -1].map((e) => Array.from({ length: n }, (_, i) => { const p = at(i), a = at(i - 1), b = at(i + 1), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, x = (b[2] - a[2]) / l * e, z = -(b[0] - a[0]) / l * e; for (let d = 2; d < 20; d += .5) if ([-1, 0, 1].every((y) => air.clear(p[0] + x * d, p[1] + y, p[2] + z * d) < 1)) return d; return 0; })); return raw[0]!.flatMap((_, i) => raw.map((r) => { const d = r[i]!, u = r[(i + 1) % n]!, v = r[(i + n - 1) % n]!; return d && u && v && Math.abs(u - d) < 2.6 && Math.abs(v - d) < 2.6 ? dm(d) : 0; })); };
  /* (over the square there is no wall near enough, and no draw to spare for it) */ const sides = [...barges, ...grand].map((b) => (b[1]! > 2400 ? b.flatMap((_, i) => (i % 3 ? [0] : [])) : beside(b))); says(`${sides.flat().filter((d) => d > 0).length} of ${sides.flat().length} places beside a wall`);
  return { grand, barges, sides };
}
const luck = (i: number, k: number): number => hash2(i, k), D = (a: P3, b: P3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const spread = <T>(all: readonly T[], at: (t: T) => P3, apart: number, most: number): T[] => { const cells = new Map<string, P3[]>(), out: T[] = [], k = (v: number): number => Math.floor(v / apart); for (const t of all) { const p = at(t), [x, y, z] = [k(p[0]), k(p[1]), k(p[2])]; let ok = true; for (let i = -1; ok && i <= 1; i++) for (let j = -1; ok && j <= 1; j++) for (let l = -1; ok && l <= 1; l++) if (cells.get(`${x + i},${y + j},${z + l}`)?.some((q) => D(p, q) < apart)) ok = false; if (!ok) continue; const id = `${x},${y},${z}`; (cells.get(id) ?? cells.set(id, []).get(id)!).push(p); out.push(t); if (out.length >= most) break; } return out; };
/** first in the places where most is seen, closer together there, and then everywhere */
const pick = <T>(all: readonly T[], at: (t: T) => P3, apart: number, most: number, /** of the whole, to the drop and to the square */ part = .14, /** so many in the ring street, and no more: that one is quiet */ ring = 0): T[] => { const free = all.filter((t) => !FREE.some((b) => inBox(at(t), b))), [drop, square, street] = FIRST, own = [...spread(free.filter((t) => street(at(t))), at, apart, ring), ...[drop, square].flatMap((f) => spread(free.filter((t) => f(at(t)) && !street(at(t))), at, apart * .62, Math.round(most * part)))]; return [...own, ...spread(free.filter((t) => { const p = at(t); return !street(p) && own.every((o) => D(at(o), p) >= apart * .62); }), at, apart, most - own.length)]; };
const shuffled = <T>(all: readonly T[], seed: number): T[] => all.map((t, i) => [luck(i, seed), t] as const).sort((a, b) => a[0] - b[0]).map(([, t]) => t);

interface Face { at: P3; /** which way it looks, radians: (sin, cos) */ yaw: number; own: boolean; high: number; top: number }
type DistrictWalls = Pick<Felt, 'city' | 'own' | 'covered'>;
function facades({ city, own, covered }: DistrictWalls): { walls: Face[]; upright: Wall[] } {
  const faces: Face[] = [], upright: Wall[] = [];
  for (const b of [...city, ...own]) {
    if (b.hy < 1.2 || (b.rot && Math.hypot(b.rot.x, b.rot.z) > .02) || (!b.own && covered.some((c) => inBox([b.x, b.y, b.z], c)))) continue;
    upright.push(b);
    const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, c = Math.cos(a), s = Math.sin(a);
    for (let side = 0; side < 4; side++) { const e = side < 2 ? 1 : -1, half = side % 2 ? b.hz : b.hx, along = side % 2 ? b.hx : b.hz; if (along < .9) continue; const ox = side % 2 ? s * e : c * e, oz = side % 2 ? c * e : -s * e, ax = side % 2 ? c : s, az = side % 2 ? -s : c; for (let q = -along + .8; q <= along - .8; q += 2.7) faces.push({ at: [b.x + ox * half + ax * q, b.y - b.hy, b.z + oz * half + az * q], yaw: Math.atan2(ox, oz), own: b.own, high: b.hy * 2, top: b.y + b.hy }); }
  }
  return { walls: shuffled(faces, 5), upright };
}

function clotheslines(air: Air, { walls, upright }: ReturnType<typeof facades>): number[][] {
  const holds = wallFixings(upright);
  const spans = walls.flatMap((w, i) => tieAcross(air, holds, w, w.at[1] + luck(i, 101) * w.high) ?? []);
  // Take a first pass across the whole skyline before doubling up in busy alleys.
  // Otherwise the supply of straight, facing walls gives almost all ties to the lower streets.
  const seen = new Set<number>(), first: typeof spans = [], rest: typeof spans = [];
  for (const span of spans) {
    const [x, y, z] = span.at;
    const block = (Math.floor(y / 64) * 8 + Math.floor((z + 256) / 64)) * 8 + Math.floor((x + 256) / 64);
    (seen.has(block) ? rest : first).push(span);
    seen.add(block);
  }
  return pick([...first, ...rest], (l) => l.at, 6.5, 480, .14, 6).map((l) => l.row);
}

/** Rehang the washing without changing a single flying route. */
export function washingIn(city: DistrictWalls & Pick<Felt, 'far'>): number[][] {
  return clotheslines(new Air(city.far), facades(city));
}

export function laysIn({ far, city, own, covered, drawn, lamps: burn }: Felt, /** rounds and ways of an earlier pass through the same air, kept as they are: finding them takes minutes */ kept: Partial<Rows> = {}): Laid {
  const said: string[] = [], says = talks(said), air = new Air(far);

  // roofs and decks under the open sky of their street: where something can be set down, 1 m over the floor, and flown off
  /** a roof and no street: no wall rises beside it, and on two sides at least it goes down 3 m or more */ const roof = (x: number, y: number, z: number): boolean => { if (air.clear(x, y + 2, z) < 3) return false; let down = 0; for (const [a, b] of [[7, 0], [-7, 0], [0, 7], [0, -7]] as const) { const f = air.clear(x + a, y + 1, z + b) ? air.floor(x + a, y + 1, z + b, 60) : null; if (air.clear(x + a, y + 1, z + b) && (f === null || y - f >= 3)) down++; } return down > 1; };
  const pads: P3[] = []; for (let x = -240; x <= 240; x += 4) for (let z = -240; z <= 240; z += 4) for (let y = 20; y < 470; y++) if (!air.clear(x, y, z) && air.clear(x, y + 1, z) && /* (a roof of a house, not the canvas over a stall) */ !air.clear(x, y - 1, z) && !air.clear(x, y - 2, z) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => !air.clear(x + a!, y, z + b!) && air.clear(x + a!, y + 1.5, z + b!) >= 1) && air.clear(x, y + 5, z) >= 3 && air.clear(x, y + 9, z) >= 4 && roof(x, y + 1, z)) pads.push([x + .5, y + 1, z + .5]);
  /* (to the centimetre: a plate for the parcels stands there) */ const roofs = pick(shuffled(pads, 3).flatMap((p): P3[] => { const g = exact(p, p[1], 1.7); return g === null ? [] : [[p[0], g, p[2]]]; }), (p) => p, 9, 500); says(`${pads.length} places to set something down, ${roofs.length} kept`);

  // the large craft, the patrols and the flocks: rounds through the widest air
  const wide: P3[] = []; for (let x = -225; x <= 225; x += 15) for (let z = -225; z <= 225; z += 15) for (let y = 40; y < 470; y += 15) if (air.clear(x, y, z) >= 7) wide.push([x, y, z]);
  const rounds = (many: number, r: number, corners: number, reach: number, seed: number, points: number, step: number, among = wide, apart = 48): number[][] => {
    const out: number[][] = [], mids: P3[] = []; for (const [i, a] of shuffled(among, seed).entries()) {
      if (out.length >= many) break; if (mids.some((m) => D(m, a) < apart) || air.clear(...a) < r) continue; const near = shuffled(among.filter((p) => { const d = D(a, p); return d > reach * .35 && d < reach && Math.abs(p[1] - a[1]) < reach * .3 && air.clear(...p) >= r; }), seed + i).slice(0, 40);
      // (its corners by bearing, so that it goes round and not to and fro)
      const by: P3[] = [a]; for (let k = 0; k < corners - 1; k++) { const from = -Math.PI + k * 2 * Math.PI / (corners - 1) + luck(i, seed + 2), p = near.find((q) => { const t = Math.atan2(q[2] - a[2], q[0] - a[0]), d = Math.atan2(Math.sin(t - from), Math.cos(t - from)); return Math.abs(d) < Math.PI / (corners - 1); }); if (p) by.push(p); } if (by.length < 3) continue;
      const way: P3[] = []; let ok = true; for (let k = 0; ok && k < by.length; k++) { const w = air.way(by[k]!, by[(k + 1) % by.length]!, r, step, 40_000); if (w) way.push(...w.slice(0, -1)); else ok = false; } if (!ok) continue;
      const s = air.smooth(way, r, points, true); if (lengthOf(s, true) < reach * .8 || sharpest(s) > BENDS) continue; out.push(flat(s)); mids.push(a);
    } return out;
  };
  const well: P3[] = [], square: P3[] = []; for (let x = -75; x <= 85; x += 5) for (let z = -30; z <= 175; z += 5) for (let y = 65; y < 330; y += 5) if (air.clear(x, y, z) >= 4) { if (y > 138 && y < 212 && Math.hypot(x - 2, z - 4) < 28) well.push([x, y, z]); if (y > 262 && FIRST[1]([x, y, z])) square.push([x, y, z]); }
  const { grand, barges, sides } = steered(air, says);
  const crafts = kept.crafts ?? rounds(14, 6, 5, 190, 11, 48, 5); says(`${crafts.length} cargo craft`); const patrols = kept.patrols ?? rounds(4, 5, 5, 150, 23, 48, 5); says(`${patrols.length} patrols`); const flocks = kept.flocks ?? [...rounds(2, 4, 4, 55, 57, 32, 4, well, 20), ...rounds(3, 4, 4, 80, 59, 32, 4, square, 26), ...rounds(14, 4, 4, 70, 37, 32, 4)]; says(`${flocks.length} flocks`);

  // the faces of all upright walls, by points along them. What a district has put its own front before is not drawn
  const fronts = facades({ city, own, covered }), { walls } = fronts;
  /** the edges of floors, decks and roofs that lie over a drop */ const edges: Face[] = []; for (const b of [...city, ...own]) {
    if (b.hy >= 1.2 || b.hy < .1 || Math.min(b.hx, b.hz) < 1.2 || (b.rot && Math.hypot(b.rot.x, b.rot.z) > .02)) continue; const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, c = Math.cos(a), s = Math.sin(a);
    for (let side = 0; side < 4; side++) {
      const e = side < 2 ? 1 : -1, half = side % 2 ? b.hz : b.hx, along = side % 2 ? b.hx : b.hz, ox = side % 2 ? s * e : c * e, oz = side % 2 ? c * e : -s * e, ax = side % 2 ? c : s, az = side % 2 ? -s : c; if (along < 1.2) continue;
      for (let q = -along + 1; q <= along - 1; q += 2.3) { const x = b.x + ox * half + ax * q, z = b.z + oz * half + az * q, top = b.y + b.hy; if (air.clear(x + ox * 1.9, top - 1, z + oz * 1.9) >= 1 && air.clear(x + ox * 1.9, top - 8, z + oz * 1.9) >= 1 && air.clear(x - ox * .8, top + 1.6, z - oz * .8) >= 1) edges.push({ at: [x, b.y - b.hy, z], yaw: Math.atan2(ox, oz), own: b.own, high: b.hy * 2, top }); }
    }
  }
  const rims = shuffled(edges, 8), out =({ at: [x, , z], yaw }: Face, d: number, y: number): P3 => [x + Math.sin(yaw) * d, y, z + Math.cos(yaw) * d]; says(`${walls.length} places on walls, ${edges.length} on edges over a drop`);
  /** the floor under a place before a wall, and whether one can stand there */ const under = (p: P3, deep: number): number => air.floor(p[0], p[1], p[2], deep) ?? -1e4;

  // delivery drones: from a roof or a window to another one, 25 to 130 m away. (A window: it hovers before the wall and hands it in. The way's first two numbers: 1 a pad on a roof, 0 a window)
  const sills = pick(walls.flatMap((w, i) => { if (w.high < 4) return []; const p = out(w, 2.6, w.at[1] + w.high * (.3 + luck(i, 61) * .5)); return air.clear(...p) >= 2 && air.clear(...out(w, 5, p[1])) >= 3 && p[1] - under(p, 12) > 4 ? [p] : []; }), (p) => p, 12, 700); const stops = [...roofs.map((p) => ({ p, pad: 1 })), ...sills.map((p) => ({ p, pad: 0 }))]; says(`${sills.length} windows to hand something in`);
  const drones: number[][] = []; { const used = new Set<number>(); let tried = 0; const flies = (i: number, most: number, own?: (p: P3) => boolean): void => {
    if (used.has(i) || drones.length >= most) return; const a = stops[i]!, b = stops.map((q, k) => ({ ...q, k, d: D(a.p, q.p) })).filter(({ p, k, d }) => k !== i && !used.has(k) && d > 25 && d < 130 && (!own || own(p))).sort((x, y) => luck(x.k, i + 7) - luck(y.k, i + 7));
    for (const { p, k, pad } of b.slice(0, 4)) { tried++; const up = (q: P3, on: number): P3 => (on ? [q[0], q[1] + 5, q[2]] : q), way = air.way(up(a.p, a.pad), up(p, pad), 2, 2, 25_000); if (!way) continue; const s = air.smooth(way, 2, 22); if (s.some((q) => Math.hypot(q[0] - TITLE.at[0], q[1] - TITLE.at[1], q[2] - TITLE.at[2]) < TITLE.free + 2)) continue; drones.push([a.pad, pad, ...flat([a.pad ? [a.p[0], a.p[1] + SITS, a.p[2]] : a.p, ...s, pad ? [p[0], p[1] + SITS, p[2]] : p])]); used.add(i); used.add(k); return; }
  }; for (const [n, f] of FIRST.entries()) for (let i = 0; i < stops.length; i++) if (f(stops[i]!.p)) flies(i, 26 * (n + 1), f); for (const { i } of shuffled(stops.map((_, i) => ({ i })), 63)) flies(i, 140); says(`${drones.length} drones (${tried} ways tried)`); }

  // small ones along the streets, from door to door, 18 to 60 m, never lower than over somebody's head
  const doors = pick(walls.flatMap((w, i) => { const y0 = w.at[1] + luck(i, 65) * Math.min(6, w.high), p0 = out(w, 1.7, y0), f = under(p0, 7); if (f < 0) return []; const p: P3 = [p0[0], f + 3.3 + luck(i, 66) * .5, p0[2]]; return p[1] < w.top && p[1] > w.at[1] && air.clear(...p) >= 1 && air.floor(p[0], p[1], p[2], 6) === f && !air.clear(...out(w, -.4, p[1])) ? [p] : []; }), (p) => p, 7, 900, .14, 20), couriers: number[][] = []; { const used = new Set<number>(); let tried = 0;
    const flies = (i: number, most: number, own?: (p: P3) => boolean): void => { if (used.has(i) || couriers.length >= most) return; const a = doors[i]!, b = doors.map((p, k) => ({ p, k, d: D(a, p) })).filter(({ p, k, d }) => k !== i && !used.has(k) && d > 18 && d < 60 && Math.abs(p[1] - a[1]) < 5 && (!own || own(p))).sort((x, y) => y.d * (.5 + luck(y.k, i + 9)) - x.d * (.5 + luck(x.k, i + 9)));
      for (const { p, k } of b.slice(0, 2)) { tried++; const way = air.way(a, p, 1, 1, 3000); if (!way) continue; const s = air.smooth(way, 1, 16); if (lengthOf(s) > 95 || s.some((q) => under(q, 9) > q[1] - 2.7)) continue; couriers.push(flat(s)); used.add(i); used.add(k); return; } };
    for (const [n, f] of [FIRST[0], FIRST[1]].entries()) for (let i = 0; i < doors.length; i++) if (f(doors[i]!)) flies(i, 14 * (n + 1), f); for (const { i } of shuffled(doors.map((_, i) => ({ i })), 67)) flies(i, 90); for (const [a, b] of STREET.couriers) { const way = air.way([...a], [...b], 1, 1, 20_000); if (!way) { says('the ring street has no way for its drone'); continue; } couriers.unshift(flat(air.smooth(way, 1, 16))); } says(`${couriers.length} from door to door (${doors.length} doors, ${tried} ways tried)`); }

  // goods hoists: a basket up and down before a house or from an edge over the drop, 9 to 45 m. Where somebody can walk under it, it stops over his head. (The last number: 1 its boom is on a wall, 0 its mast stands on an edge)
  const lift = (w: Face, i: number, high: number, wall: 0 | 1): { at: P3; row: number[] }[] => {
    const p = out(w, 1.9, high); if (air.clear(...p) < 1 || !air.line([p[0], high, p[2]], [p[0], high + (wall ? 1.5 : .8), p[2]], 1)) return [];
    const low = Math.max(under(p, 60) + OVER + 1.2, high - 24 - luck(i, 71) * 22); if (high - low < 9 || !air.line([p[0], low - 1, p[2]], p, 1)) return []; return [{ at: p, row: [dm(p[0]), dm(p[2]), dm(low), dm(high), Math.round(w.yaw / RAD), wall] }];
  };
  const hoists = pick(shuffled([...rims.flatMap((w, i) => lift(w, i, w.top + 1.1, 0)), ...walls.flatMap((w, i) => (w.high < 3 || air.clear(...out(w, 1, w.top - .8)) < 1 ? [] : lift(w, i, w.top - .8, 1)))], 9), (h) => h.at, 13, 190, .14, 6).map((h) => h.row); says(`${hoists.length} goods hoists`);

  // fans in the walls over the streets, and steam out of some
  const streets = (w: Face, d: number, lo: number, hi: number, k: number): P3 | null => { const y = w.at[1] + luck(k, 81) * w.high; const p = out(w, d, y); if (air.clear(...p) < 1) return null; const f = under(p, 14); return y - f > lo && y - f < hi && y < w.top - .8 && y > w.at[1] + .8 ? p : null; };
  const fans = pick(walls.flatMap((w, i) => { const p = streets(w, .9, 2.9, 9, i); return p ? [{ at: p, row: [dm(w.at[0]), dm(p[1]), dm(w.at[2]), Math.round(w.yaw / RAD), Math.round(6 + luck(i, 83) * 6)] }] : []; }), (f) => f.at, 7, 1000, .14, 14).map((f) => f.row); says(`${fans.length} fans`);
  const smokes = pick(walls.flatMap((w, i) => { const p = streets(w, 1, 2.2, 5, i + 9000); if (!p) return []; const c = air.roof(p[0], p[1], p[2], 16) ?? p[1] + 16; return c - p[1] < 4 ? [] : [{ at: p, row: [dm(w.at[0] + Math.sin(w.yaw) * .35), dm(p[1]), dm(w.at[2] + Math.cos(w.yaw) * .35), dm(Math.min(9, c - p[1] - 1)), Math.round(luck(i, 91) * 100)] }]; }), (s) => s.at, 9, 600, .14, 8).map((s) => s.row); says(`${smokes.length} plumes of steam`);

  // washing between two walls that look at each other, high over whoever goes under it
  const lines2 = clotheslines(air, fronts); says(`${lines2.length} lines of washing`);

  // lamps on a cord under whatever is over a street; water that drips from an edge; and long falls down the drop
  const heads: { at: P3; y: number; f: number }[] = []; for (let x = -236; x <= 236; x += 3) for (let z = -236; z <= 236; z += 3) for (let y = 14; y < 470; y++) if (!air.clear(x, y + 1, z) && air.clear(x, y, z)) { const f = air.floor(x, y, z, 80); if (f !== null) heads.push({ at: [x, y, z], y: y + 1, f }); }
  const some = shuffled(heads, 6), lamps = pick(some.flatMap(({ at: [x, y, z], y: c, f }, i) => { const h = c - f; if (h < 4 || h > 11 || air.clear(x, f + 1.5, z) < 1 || air.clear(x, y - 1, z) < 1) return []; const long = Math.min(h - OVER - .5, .9 + luck(i, 111) * 1.6); return long < .7 ? [] : [{ at: [x, c, z] as P3, row: [dm(x), dm(c - .5), dm(z), dm(long)] }]; }), (l) => l.at, 8.5, 560).map((l) => l.row); says(`${lamps.length} swinging lamps`);
  const edge = (x: number, y: number, z: number): boolean => [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => air.clear(x + a!, y + 1, z + b!) >= 1), drips = pick(some.flatMap(({ at: [x, y, z], y: c, f }) => { const h = c - f; return h > 3 && h < 18 && edge(x, y, z) ? [{ at: [x, c, z] as P3, row: [dm(x), dm(c - .5), dm(z), dm(h - .5)] }] : []; }), (l) => l.at, 6, 1000, .14, 26).map((l) => l.row); says(`${drips.length} dripping edges`);
  const fallsAt = (w: Face, least: number): { at: P3; row: number[] }[] => { const y = w.top - .35, p = out(w, 1.4, y); if (air.clear(...p) < 1) return []; const f = air.floor(p[0], p[1], p[2], 90); return f === null || y - f < least || !air.line(p, [p[0], f + 1, p[2]], 1) ? [] : [{ at: p, row: [dm(w.at[0] + Math.sin(w.yaw) * .25), dm(y), dm(w.at[2] + Math.cos(w.yaw) * .25), dm(y - f), Math.round(w.yaw / RAD)] }]; };
  // two in the drop: one on the far side as one comes up the stair, and one far from that; the others wherever there is room
  const inDrop = rims.filter((w) => FIRST[0](w.at)), seenAt: P3 = [16, 138, -26], one = inDrop.flatMap((w) => (D(w.at, seenAt) < 16 ? fallsAt(w, 14) : [])).sort((a, b) => D(a.at, seenAt) - D(b.at, seenAt)).slice(0, 1), two = inDrop.flatMap((w) => (one.every((o) => D(o.at, w.at) > 45) ? fallsAt(w, 26) : [])).slice(0, 1);
  const falls = [...one, ...two, ...spread(rims.filter((w) => !FIRST[0](w.at)).flatMap((w) => fallsAt(w, 26)), (l) => l.at, 42, 26)].map((l) => l.row); says(`${falls.length} long falls of water, ${one.length + two.length} of them in the drop`);

  // cats and rats along the foot of a wall
  /* (cats where a lamp reaches them, for elsewhere nobody sees one; rats in the dark) */ const lit = ([x, y, z]: P3): boolean => burn.some(([a, b, c, r]) => { const d = D([x, y, z], [a, b, c]); if (b < y || d > r * .7) return false; /* (and nothing stands between) */ for (let s = .5; s < d - 1; s += .4) if (!air.clear(x + (a - x) * s / d, y + .4 + (b - y - .4) * s / d, z + (c - z) * s / d)) return false; return true; });
  const lanes = walls.flatMap((w, i) => { const y = w.at[1] + 1, p = out(w, .9, y); if (air.clear(...p) < 1) return []; const f = air.floor(p[0], y + .5, p[2], 2.2); if (f === null) return []; const ax = Math.cos(w.yaw), az = -Math.sin(w.yaw), at = (q: number): P3 => [w.at[0] + Math.sin(w.yaw) * .62 + ax * q, f + .5, w.at[2] + Math.cos(w.yaw) * .62 + az * q]; const ok = (q: number): boolean => { const [x, y0, z] = at(q); return air.clear(x + Math.sin(w.yaw) * .4, y0, z + Math.cos(w.yaw) * .4) >= 1 && !air.clear(x + Math.sin(w.yaw) * .4, y0 - 1, z + Math.cos(w.yaw) * .4); }; let a = 0, b = 0; while (a > -5 && ok(a - .5)) a -= .5; while (b < 5 && ok(b + .5)) b += .5; if (b - a < 3.5) return []; const g = exact(at(0), f); return g === null ? [] : [{ at: at(0), row: [dm(at(a + .4)[0]), Math.round(g * 100), dm(at(a + .4)[2]), dm(at(b - .4)[0]), dm(at(b - .4)[2]), lit(at((a + b) / 2)) && !HOT.some((h) => inBox(at((a + b) / 2), h)) ? 1 : 0] }]; }), cats = pick(lanes.filter((l) => l.row[5]), (l) => l.at, 14, 180, .14, 4), rats = pick(lanes.filter((l) => !l.row[5]), (l) => l.at, 9, 320, .14, 0), beasts = [...cats, ...rats].map((l) => l.row); says(`${cats.length} cats under a lamp, ${rats.length} rats`);
  /** a floor's height to the centimetre, where the cells only know the metre */
  function exact([x, , z]: P3, f: number, /** only on the city's own, at least so wide each way */ wide = 0): number | null { let top: number | null = null, broad = false; for (const b of near(x, z)) { if (b.rot && Math.hypot(b.rot.x, b.rot.z) > .02) continue; const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, c = Math.cos(a), s = Math.sin(a), dx = x - b.x, dz = z - b.z, t = b.y + b.hy; if (Math.abs(dx * c - dz * s) <= b.hx && Math.abs(dx * s + dz * c) <= b.hz && Math.abs(t - f) < 1.6 && (top === null || t > top)) { top = t; broad = !wide || (!b.own && Math.min(b.hx, b.hz) >= wide); } } return broad ? top : null; }

  // welders' sparks, high on what is being mended, and screens on the great blank walls
  const sparks = pick(walls.flatMap((w, i) => { const y = w.at[1] + luck(i, 131) * w.high, p = out(w, 1, y); if (air.clear(...p) < 1 || y > w.top - .5) return []; const f = air.floor(p[0], p[1], p[2], 30); return f === null || y - f < 6 ? [] : [{ at: p, row: [w.at[0] + Math.sin(w.yaw) * .1, y, w.at[2] + Math.cos(w.yaw) * .1].map(dm) }]; }), (l) => l.at, 44, 34).map((l) => l.row); says(`${sparks.length} welders`);
  const screens = pick(walls.flatMap((w, i) => { if (w.high < 11) return []; const tall = luck(i, 141) < .6, W = tall ? 5 : 8, H = tall ? 9 : 5, y = w.at[1] + w.high * (.45 + luck(i, 142) * .4), p = out(w, 14, y); if (y + H / 2 > w.top || air.clear(...p) < 5 || !air.line(out(w, 1.6, y), p, 1)) return []; const ax = Math.cos(w.yaw), az = -Math.sin(w.yaw); for (const e of [-1, 0, 1]) for (const h of [-1, 0, 1]) { const q = out(w, 1.6, y + h * (H / 2 - .3)); if (air.clear(q[0] + ax * e * W / 2, q[1], q[2] + az * e * W / 2) < 1) return []; const b = out(w, -.3, y + h * (H / 2 - .3)); if (air.clear(b[0] + ax * e * (W / 2 - .4), b[1], b[2] + az * e * (W / 2 - .4))) return []; } const f = air.floor(p[0], p[1], p[2], 400); if (f !== null && y - H / 2 - f < 3.5) return []; return [{ at: p, row: [dm(w.at[0] + Math.sin(w.yaw) * .55), dm(y), dm(w.at[2] + Math.cos(w.yaw) * .55), Math.round(w.yaw / RAD), dm(W), dm(H), Math.floor(luck(i, 143) * 4)] }]; }), (l) => l.at, 38, 44).map((l) => l.row).flatMap((r) => { const o = clears(r, drawn); return o ? [o] : []; }); { /* (the two set by hand come in place of those nearest to them) */ for (const s of SCREENS) screens.splice(screens.map((r, i) => [D([r[0]!, r[1]!, r[2]!], [s[0]!, s[1]!, s[2]!]), i] as const).sort((a, b) => a[0] - b[0])[0]![1], 1); screens.unshift(...SCREENS.map((s) => [...s])); } mixes(screens, SCREENS.length); says(`${screens.length} screens, ${screens.filter((r) => r[7]! > 6).length} of them on long arms before what the house has on its wall`);
  function near(x: number, z: number): readonly Wall[] { if (!byPlace.size) for (const b of [...city, ...own]) { const r = Math.hypot(b.hx, b.hz); for (let i = Math.floor((b.x - r) / 8); i <= Math.floor((b.x + r) / 8); i++) for (let k = Math.floor((b.z - r) / 8); k <= Math.floor((b.z + r) / 8); k++) { const id = i * 1000 + k, l = byPlace.get(id); if (l) l.push(b); else byPlace.set(id, [b]); } } return byPlace.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8)) ?? []; }
  const arch: number[][] = []; { const way = ARCH.flatMap((p, i) => air.way([...p], [...ARCH[(i + 1) % ARCH.length]!], 5, 4, 30_000)?.slice(0, -1) ?? [null]); if (way.includes(null)) says('no way over the great arch'); else { const o = air.smooth(way as P3[], 5, 64, true), first = o.map((p, i) => [D(p, [...ARCH[0]!]), i] as const).sort((a, b) => a[0] - b[0])[0]![1], from = [...o.slice(first), ...o.slice(0, first)]; says(`over the great arch: ${lengthOf(o, true).toFixed(0)} m, sharpest bend ${sharpest(o).toFixed(0)}`); arch.push(flat(from)); } }
  // by hand (./by-hand.ts), before all others
  drips.unshift(...STREET.drips.map((r) => r.map(dm))); fans.unshift(...STREET.fans.map(([x, y, z, yaw, s]) => [dm(x), dm(y), dm(z), yaw, dm(s), 1])); smokes.unshift(...STREET.grates.map(([x, y, z, long]) => [dm(x), dm(y), dm(z), dm(long), 137, 1])); beasts.unshift(...STREET.cats.map(([x, y, z, u, v, fur]) => [dm(x), Math.round(y * 100), dm(z), dm(u), dm(v), fur]));
  void even; return { rows: { arch, city: now.city, couriers, drones, barges, grand, sides, crafts, patrols, flocks, hoists, fans, smokes, washing: lines2, lamps, drips, falls, beasts, sparks, screens }, said };
}
const byPlace = new Map<number, Wall[]>();
