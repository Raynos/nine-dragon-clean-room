// A building's inside from a seed, one floor at a time. No three.js, no Rapier, no DOM. Metres; tiles of 1 m; bays of 5 m.
// The label grid is the plan: every tile names its room, and walls, doors, windows, colliders and nav are read off it.
export const TILE = 1, BAY = 5, STOREY = 3.5, SLAB = .25, WALL = .1, DOOR = 1;

export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const mix = (...v: number[]) => { let h = 2166136261; for (const x of v) { h = Math.imul(h ^ (x | 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); } return (h ^ (h >>> 15)) >>> 0; };

export type Trade = 'flat' | 'family' | 'cubicles' | 'plastics' | 'garment' | 'metal' | 'food' | 'dentist' | 'clinic' | 'shop' | 'canteen' | 'school' | 'shrine' | 'store' | 'empty';
export interface Building { id: number; seed: number; bx: number; bz: number; storeys: number; /** street doors: side 0 W, 1 E, 2 N, 3 S */ doors: { s: number; side: number }[]; low: number }
export interface Room { id: number; unit: number; kind: string; x0: number; z0: number; x1: number; z1: number }
export interface Unit { id: number; trade: Trade; x0: number; z0: number; x1: number; z1: number; people: number; age: number; tidy: number; tone: number; door: Gap }
export interface Gap { x: number; z: number; /** 0: wall across x (between x-1 and x), 1: across z */ ax: 0 | 1; a: number; b: number; street?: boolean }
export interface Prop { mod: number; x: number; y: number; z: number; w: number; d: number; h: number; yaw: number; room: number; solid: boolean }
export interface Piece { kind: 'slab' | 'column' | 'wall' | 'stair' | 'outer'; x: number; y: number; z: number; hx: number; hy: number; hz: number; bay: number }
export interface Floor { b: Building; s: number; nx: number; nz: number; grid: Int16Array; rooms: Room[]; units: Unit[]; gaps: Gap[]; windows: Gap[]; props: Prop[]; pieces: Piece[]; core: [number, number, number, number]; dropped: number; tried: number }

/** what a trade has in each kind of room: [module, w, d, h, where, how many: base, per m², solid] */
type Item = [mod: string, w: number, d: number, h: number, at: 'wall' | 'corner' | 'middle' | 'high', base: number, per: number, solid?: boolean];
const I = (mod: string, w: number, d: number, h: number, at: Item[4], base = 1, per = 0, solid = true): Item => [mod, w, d, h, at, base, per, solid];
export const SETS: Record<string, Item[]> = {
  living: [I('bunk', 2, .9, 1.7, 'corner'), I('altar', .6, .4, 1.4, 'wall'), I('table', .9, .9, .75, 'middle', 1), I('tv', .8, .5, 1.1, 'wall'), I('stool', .35, .35, .45, 'middle', 1, .08), I('shelf', 1, .4, 1.9, 'wall', 0, .08), I('fan', .4, .4, 1.2, 'wall', 0, .03), I('boxes', .8, .5, .9, 'wall', 0, .07)],
  bed: [I('bed', 1.9, 1.2, .5, 'corner'), I('wardrobe', 1, .55, 1.9, 'wall'), I('desk', .9, .5, .75, 'wall', 0, .08), I('boxes', .8, .5, .9, 'wall', 0, .1)],
  bath: [I('toilet', .45, .65, .8, 'corner'), I('basin', .5, .4, .85, 'wall'), I('bucket', .35, .35, .4, 'wall')],
  kitchen: [I('stove', 1.2, .55, .9, 'wall'), I('sink', .8, .5, .9, 'wall'), I('fridge', .6, .6, 1.5, 'corner', 0, .15)],
  cubicle: [I('bunk', 2, .9, 1.7, 'corner'), I('boxes', .5, .5, .9, 'wall')],
  hall: [I('stove', 1.2, .55, .9, 'wall'), I('lockers', 1, .45, 1.8, 'wall', 1, .05), I('stool', .35, .35, .45, 'middle', 0, .06)],
  plastics: [I('press', 1.6, .9, 1.8, 'wall', 1, .07), I('bench', 1.6, .7, .85, 'middle', 0, .04), I('sacks', .9, .7, .8, 'wall', 1, .1), I('boxes', .8, .5, .9, 'wall', 1, .1), I('stool', .35, .35, .45, 'middle', 1, .05)],
  garment: [I('sewing', 1.1, .6, 1.1, 'wall', 2, .1), I('cutting', 2, 1, .9, 'middle', 0, .04), I('rail', 1.4, .5, 1.6, 'wall', 1, .06), I('stool', .35, .35, .45, 'middle', 1, .06), I('sacks', .9, .7, .8, 'wall', 0, .06)],
  metal: [I('lathe', 1.4, .7, 1.3, 'wall', 1, .06), I('bench', 1.6, .7, .85, 'wall', 1, .05), I('rack', 1.2, .5, 1.9, 'wall', 1, .05), I('drum', .6, .6, .9, 'corner', 0, .06)],
  food: [I('vat', .9, .9, 1, 'wall', 1, .07), I('steel', 1.6, .7, .9, 'middle', 1, .04), I('rack', 1.2, .5, 1.9, 'wall', 1, .06), I('sacks', .9, .7, .8, 'corner', 1, .05), I('bucket', .35, .35, .4, 'wall', 1, .1)],
  surgery: [I('chair', .7, 1.6, 1.3, 'middle'), I('cabinet', .9, .45, 1.6, 'wall', 1, .08), I('basin', .5, .4, .85, 'wall')],
  waiting: [I('benchseat', 1.6, .5, .8, 'wall', 1, .08), I('desk', .9, .5, .75, 'wall'), I('plant', .4, .4, 1, 'corner')],
  front: [I('counter', 1.6, .6, 1, 'middle'), I('shelf', 1, .4, 1.9, 'wall', 2, .12), I('crate', .6, .5, .5, 'wall', 1, .12), I('stool', .35, .35, .45, 'wall', 1, 0)],
  canteen: [I('table', .9, .9, .75, 'middle', 1, .08), I('stool', .35, .35, .45, 'middle', 2, .2), I('counter', 1.6, .6, 1, 'wall'), I('fridge', .6, .6, 1.5, 'corner')],
  class: [I('desk', .9, .5, .75, 'middle', 2, .14), I('stool', .35, .35, .45, 'middle', 2, .14), I('board', 1.8, .2, 1.8, 'wall')],
  shrine: [I('altar', 1.6, .7, 1.8, 'wall'), I('urn', .5, .5, .8, 'middle'), I('benchseat', 1.6, .5, .8, 'wall', 1, .04)],
  store: [I('rack', 1.2, .5, 1.9, 'wall', 1, .1), I('boxes', .8, .5, .9, 'wall', 1, .14), I('sacks', .9, .7, .8, 'corner', 0, .08)],
  empty: [I('sacks', .9, .7, .8, 'corner', 1, .02), I('boxes', .8, .5, .9, 'wall', 0, .03)],
  corridor: [I('boxes', .5, .35, .9, 'wall', 0, .03), I('bucket', .35, .35, .4, 'wall', 0, .03)],
};
/** half a door: 0.45 is a real one, 0.6 is what a nav grid of 0.5 m needs */
export const HALF = Number((globalThis as any).process?.argv?.find((v: string) => v.startsWith('half='))?.slice(5) ?? .6), KEEP = Math.round(HALF * 4);
export const MODS = [...new Set(Object.values(SETS).flat().map((i) => i[0]))];
const modOf = new Map(MODS.map((m, i) => [m, i]));

/** who takes a unit, by floor: goods and customers low, homes high, huts at the top */
const LOW: [Trade, number][] = [['shop', 5], ['canteen', 3], ['dentist', 3], ['clinic', 2], ['food', 3], ['metal', 2], ['store', 1]];
const MID: [Trade, number][] = [['flat', 5], ['family', 4], ['cubicles', 1], ['plastics', 2], ['garment', 2], ['school', .4], ['shrine', .3], ['store', .6], ['empty', .4]];
const HIGH: [Trade, number][] = [['flat', 6], ['family', 5], ['cubicles', 1.5], ['garment', .6], ['shrine', .3], ['empty', .6]];
const pick = (r: () => number, l: [Trade, number][], w: number): Trade => { const f = l.filter(([t]) => (t !== 'cubicles' || w >= 5) && (t !== 'family' || w >= 5)); let v = r() * f.reduce((s, q) => s + q[1], 0); for (const [t, p] of f) if ((v -= p) <= 0) return t; return f[0][0]; };

/** the same for every floor of a building: where the stair and the corridor are, so that they stack */
export function spine(b: Building) {
  const r = rng(mix(b.seed, 77)), nx = b.bx * BAY, nz = b.bz * BAY;
  // the corridor has one wall on a column line, so no column ever stands in it
  const can = Array.from({ length: b.bx - 1 }, (_, i) => (i + 1) * BAY).flatMap((c) => [c, c - 2]).filter((l) => l >= 3 && nx - l - 2 >= 3), left = can[Math.floor(r() * can.length)];
  const west = r() < .5, fits = Array.from({ length: nz - 5 }, (_, i) => i).filter((z) => (z % BAY) >= 1 && (z % BAY) <= 3 && z >= 2 && z + 5 <= nz - 2 || z === 0 && false), cz = fits.length ? fits[Math.floor(r() * fits.length)] : 2;
  // the stair is 3 x 5: two flights 1.5 m wide of 3 m, a landing at each end; its long side lies along the corridor
  const core: [number, number, number, number] = west ? [left - 3, cz, left, cz + 5] : [left + 2, cz, left + 5, cz + 5];
  return { nx, nz, left, core };
}

/** a door slides along its wall until no column stands in it */
const clear = (m: number, lo: number, hi: number, half: number, line: number): number => { if (line % BAY) return m; for (let d = 0; d < 3; d += .1) for (const v of [m + d, m - d]) if (v - half >= lo + .05 && v + half <= hi - .05 && Math.abs(v - Math.round(v / BAY) * BAY) > half + .22) return v; return m; };

export function makeFloor(b: Building, s: number): Floor {
  const { nx, nz, left, core } = spine(b), r = rng(mix(b.seed, s, 9)), grid = new Int16Array(nx * nz).fill(-1);
  const f: Floor = { b, s, nx, nz, grid, rooms: [], units: [], gaps: [], windows: [], props: [], pieces: [], core, dropped: 0, tried: 0 };
  const put = (unit: number, kind: string, x0: number, z0: number, x1: number, z1: number): Room => { const q = { id: f.rooms.length, unit, kind, x0, z0, x1, z1 }; f.rooms.push(q); for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) grid[z * nx + x] = q.id; return q; };
  const hall = put(-1, 'corridor', left, 0, left + 2, nz), stair = put(-1, 'stair', ...core);
  f.gaps.push({ ax: 0, x: core[0] < left ? left : left + 2, z: 0, a: core[1] + .2, b: core[1] + 1.8 });
  // what is left of the two strips beside the stair, cut into units
  const strips: [number, number, number, number][] = [];
  for (const [x0, x1] of [[0, left], [left + 2, nx]]) {
    if (core[0] >= x0 && core[2] <= x1) {
      strips.push([x0, 0, x1, core[1]], [x0, core[3], x1, nz]);
      // the pocket behind the stair goes to the unit north of it as a wing, if it is deep enough to use
      const px0 = core[0] > x0 ? x0 : core[2], px1 = core[0] > x0 ? core[0] : x1;
      if (px1 - px0 >= 2) strips[strips.length - 2] = [x0, 0, x1, core[1]], pocket = [px0, core[1], px1, core[3]]; else if (px1 > px0) put(-1, 'shaft', px0, core[1], px1, core[3]);
    } else strips.push([x0, 0, x1, nz]);
  }
  for (const [x0, z0, x1, z1] of strips) {
    const long = z1 - z0; if (long < 2) { if (long > 0) put(-1, 'niche', x0, z0, x1, z1); continue; }
    const cuts = [0]; let at = 0; while (long - at >= 7) { const w = 3 + Math.floor(r() * 4); if (long - at - w < 3) break; at += w; cuts.push(at); } cuts.push(long);
    for (let i = 0; i + 1 < cuts.length; i++) unit(f, put, r, x0, z0 + cuts[i], x1, z0 + cuts[i + 1], x0 < left ? 'e' : 'w');
  }
  if (pocket) { // joined to a neighbour unit through a door: a store or a second room
    const [px0, pz0, px1, pz1] = pocket; pocket = null; const q = put(f.units.length ? f.units[0].id : -1, 'store', px0, pz0, px1, pz1);
    let done = false; for (const zz of [pz0, pz1]) { if (done) break; for (let x = px0; x < px1; x++) { const o = zz === pz0 ? zz - 1 : zz; if (o < 0 || o >= nz) continue; const n = grid[o * nx + x]; if (n >= 0 && f.rooms[n].unit >= 0 && f.rooms[n].kind !== 'bath') { q.unit = f.rooms[n].unit; f.gaps.push({ ax: 1, x: 0, z: zz, a: x + .05, b: x + .95 }); done = true; break; } } }
    if (!done) q.kind = 'shaft';
  }
  void hall; void stair;
  for (const d of b.doors) if (d.s === s) f.gaps.push(d.side === 2 ? { ax: 1, x: 0, z: 0, a: left + .3, b: left + 1.7, street: true } : { ax: 1, x: 0, z: nz, a: left + .3, b: left + 1.7, street: true });
  shell(f); furnish(f, r); return f;
}
let pocket: [number, number, number, number] | null = null;

type Put = (unit: number, kind: string, x0: number, z0: number, x1: number, z1: number) => Room;
/** rooms in a unit: a few templates, sized to fit. The corridor is on side `to`; the light is on the other */
function unit(f: Floor, put: Put, r: () => number, x0: number, z0: number, x1: number, z1: number, to: 'e' | 'w') {
  const w = z1 - z0, d = x1 - x0, trade = pick(r, f.s <= f.b.low ? LOW : f.s >= f.b.storeys - 2 ? HIGH : MID, w), id = f.units.length;
  const flip = r() < .5, u = (a: number) => (flip ? w - a : a);
  // plan axes: p = metres in from the corridor, q = metres along it
  const box = (kind: string, p0: number, q0: number, p1: number, q1: number) => { const a = Math.min(u(q0), u(q1)), b = Math.max(u(q0), u(q1)); return to === 'e' ? put(id, kind, x1 - p1, z0 + a, x1 - p0, z0 + b) : put(id, kind, x0 + p0, z0 + a, x0 + p1, z0 + b); };
  const acrossP = (p: number, q0: number, q1: number) => { const lo = z0 + Math.min(u(q0), u(q1)), hi = z0 + Math.max(u(q0), u(q1)), h = Math.min(HALF, (hi - lo) / 2 - .05), x = to === 'e' ? x1 - p : x0 + p, m = clear((lo + hi) / 2, lo, hi, h, x); f.gaps.push({ ax: 0, x, z: 0, a: m - h, b: m + h }); };
  const acrossQ = (q: number, p0: number, p1: number) => { const lo = to === 'e' ? x1 - p1 : x0 + p0, hi = to === 'e' ? x1 - p0 : x0 + p1, h = Math.min(HALF, (hi - lo) / 2 - .05), z = z0 + u(q), m = clear((lo + hi) / 2, lo, hi, h, z); f.gaps.push({ ax: 1, x: 0, z, a: m - h, b: m + h }); };
  const front = (q0: number, q1: number) => { acrossP(0, q0, q1); return f.gaps[f.gaps.length - 1]; };
  let door: Gap;
  if (trade === 'flat' || trade === 'family') {
    const two = trade === 'family' && d >= 6 && w >= 5; // a second room only where both stay 2 m deep or more
    if (w >= 4) { box('bath', 0, 0, 2, 2); const kd = Math.min(2, d - 2); if (d >= 4) box('kitchen', 2, 0, 2 + kd, 2); const bedAt = two ? Math.max(4, d - 3) : d;
      box('living', 0, 2, bedAt, w); if (d > 4 && bedAt > 4) box('alcove', 4, 0, bedAt, 2); if (two) { box('bed', bedAt, 0, d, w); acrossP(bedAt, 2, w); }
      door = front(2, w); acrossQ(2, .1, 1.9); if (d >= 4) acrossQ(2, 2.1, 2 + kd - .1); if (d > 4 && bedAt > 4) acrossQ(2, 4, bedAt); }
    else { box('living', 0, 0, d - 2, w); box('bath', d - 2, 0, d, w); door = front(0, w); acrossP(d - 2, 0, w); }
  } else if (trade === 'cubicles') { const n = Math.floor(d / 2); box('hall', 0, 2, d, w); for (let i = 0; i < n; i++) { const e = i === n - 1 ? d : i * 2 + 2; box('cubicle', i * 2, 0, e, 2); acrossQ(2, i * 2, i * 2 + 2); } door = front(2, w); }
  else if (trade === 'dentist' || trade === 'clinic') { const c = Math.max(2, Math.min(d - 2, Math.round(d / 2))); box('waiting', 0, 0, c, w); box('surgery', c, 0, d, w); door = front(0, 2); acrossP(c, w - 2, w); }
  else { const big = trade === 'shop' ? 'front' : trade === 'canteen' || trade === 'store' || trade === 'empty' || trade === 'shrine' ? trade : trade === 'school' ? 'class' : trade;
    if (d >= 5 && trade !== 'empty' && trade !== 'shrine') { box(big, 0, 0, d - 2, w); box(trade === 'canteen' ? 'kitchen' : 'store', d - 2, 0, d, w); acrossP(d - 2, w - 2, w); } else box(big, 0, 0, d, w); door = front(0, 2); }
  f.units.push({ id, trade, x0, z0, x1, z1, people: 1 + Math.floor(r() * 6), age: Math.floor(18 + r() * 62), tidy: r(), tone: Math.floor(r() * 8), door });
}

/** slabs, columns, stairs and walls, each cut at the bay lines and named by its bay: the same names the collapse test uses */
export function shell(f: Floor) {
  const { nx, nz, grid, core, b, s } = f, bay = (x: number, z: number) => Math.min(b.bz - 1, Math.max(0, Math.floor(z / BAY))) * b.bx + Math.min(b.bx - 1, Math.max(0, Math.floor(x / BAY)));
  const at = (x: number, z: number) => (x < 0 || z < 0 || x >= nx || z >= nz ? -2 : grid[z * nx + x]);
  // the slab of a bay, less the stair hole: at most four rectangles
  for (let k = 0; k < b.bz; k++) for (let i = 0; i < b.bx; i++) {
    const r = [i * BAY, k * BAY, i * BAY + BAY, k * BAY + BAY], h = [Math.max(r[0], core[0]), Math.max(r[1], core[1] + 1), Math.min(r[2], core[2]), Math.min(r[3], core[3] - .8)];
    const add = (x0: number, z0: number, x1: number, z1: number) => { if (x1 - x0 > .01 && z1 - z0 > .01) f.pieces.push({ kind: 'slab', x: (x0 + x1) / 2, y: -SLAB / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: SLAB / 2, hz: (z1 - z0) / 2, bay: k * b.bx + i }); };
    if (s === 0 || h[2] <= h[0] || h[3] <= h[1]) add(r[0], r[1], r[2], r[3]); else { add(r[0], r[1], r[2], h[1]); add(r[0], h[3], r[2], r[3]); add(r[0], h[1], h[0], h[3]); add(h[2], h[1], r[2], h[3]); }
    f.pieces.push({ kind: 'column', x: i * BAY + (i ? 0 : .2), y: STOREY / 2, z: k * BAY + (k ? 0 : .2), hx: .2, hy: STOREY / 2, hz: .2, bay: k * b.bx + i });
  }
  if (s < b.storeys - 1) { // two flights and the half landing, as boxes the hero can step up
    const [x0, z0, x1, z1] = core, m = (x0 + x1) / 2, n = 10; for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) { const h = (i + 1 + q * n) * STOREY / (2 * n) - .001, z = q ? z1 - 1 - (i + .5) * .3 : z0 + 1 + (i + .5) * .3, x = q ? (m + x1) / 2 : (x0 + m) / 2; f.pieces.push({ kind: 'stair', x, y: h - .1, z, hx: (m - x0) / 2, hy: .1, hz: .15, bay: bay(x, z) }); }
    f.pieces.push({ kind: 'stair', x: m, y: STOREY / 2 - .1, z: z1 - .5, hx: (x1 - x0) / 2, hy: .1, hz: .5, bay: bay(m, z1 - .5) });
  }
  // walls: wherever two labels meet, in runs, cut at doors and bay lines
  const run = (ax: 0 | 1, line: number, a: number, e: number, outer: boolean) => {
    const holes = f.gaps.filter((g) => g.ax === ax && (ax ? g.z : g.x) === line && g.b > a && g.a < e).map((g) => [g.a, g.b, 2.1]);
    if (outer) for (let v = Math.ceil(a); v + 1 <= e; v += 2) if (!holes.some((h) => h[1] > v && h[0] < v + 1)) f.windows.push({ ax, x: line, z: line, a: v + .1, b: v + .9 });
    const stops = [a]; for (let v = Math.ceil((a + .001) / BAY) * BAY; v < e; v += BAY) stops.push(v); stops.push(e);
    const wall = (p: number, q: number, y0: number, y1: number) => { if (q - p < .02) return; const mid = (p + q) / 2, x = ax ? mid : line, z = ax ? line : mid; f.pieces.push({ kind: outer ? 'outer' : 'wall', x, y: (y0 + y1) / 2, z, hx: ax ? (q - p) / 2 : WALL / 2, hy: (y1 - y0) / 2, hz: ax ? WALL / 2 : (q - p) / 2, bay: bay(x - (x >= nx ? .1 : 0), z - (z >= nz ? .1 : 0)) }); };
    for (let i = 0; i + 1 < stops.length; i++) { let p = stops[i]; const end = stops[i + 1]; for (const h of holes.sort((u, v) => u[0] - v[0])) { if (h[1] <= p || h[0] >= end) continue; wall(p, Math.max(p, h[0]), 0, STOREY - SLAB); wall(Math.max(p, h[0]), Math.min(end, h[1]), h[2], STOREY - SLAB); p = Math.min(end, h[1]); } wall(p, end, 0, STOREY - SLAB); }
  };
  for (let x = 0; x <= nx; x++) for (let z = 0; z < nz;) { const a = at(x - 1, z), c = at(x, z); if (a === c || (a < 0 && c < 0)) { z++; continue; } let e = z + 1; while (e < nz && at(x - 1, e) === a && at(x, e) === c) e++; run(0, x, z, e, x === 0 || x === nx); z = e; }
  for (let z = 0; z <= nz; z++) for (let x = 0; x < nx;) { const a = at(x, z - 1), c = at(x, z); if (a === c || (a < 0 && c < 0)) { x++; continue; } let e = x + 1; while (e < nx && at(e, z - 1) === a && at(e, z) === c) e++; run(1, z, x, e, z === 0 || z === nz); x = e; }
}

const Q = 4; // furniture is laid out on a grid of 0.25 m
/** big things first; what does not fit, or would shut a door off, is left out */
function furnish(f: Floor, r: () => number) {
  for (const room of f.rooms) {
    const u = f.units[room.unit], set = SETS[room.kind === 'alcove' ? 'store' : room.kind]; if (!set) continue;
    const w = (room.x1 - room.x0) * Q, d = (room.z1 - room.z0) * Q, busy = new Uint8Array(w * d), ways: number[] = [];
    const inX = room.x0 + WALL / 2, inZ = room.z0 + WALL / 2; void inX; void inZ;
    for (const g of f.gaps) { // keep the space inside each door free, and remember where one comes in
      const m = (g.a + g.b) / 2; let gx: number, gz: number;
      if (g.ax === 0) { if ((g.x !== room.x0 && g.x !== room.x1) || m < room.z0 || m > room.z1) continue; gx = g.x === room.x0 ? 0 : w - 1; gz = Math.floor((m - room.z0) * Q); } else { if ((g.z !== room.z0 && g.z !== room.z1) || m < room.x0 || m > room.x1) continue; gz = g.z === room.z0 ? 0 : d - 1; gx = Math.floor((m - room.x0) * Q); }
      for (let z = Math.max(0, gz - KEEP); z <= Math.min(d - 1, gz + KEEP); z++) for (let x = Math.max(0, gx - KEEP); x <= Math.min(w - 1, gx + KEEP); x++) busy[z * w + x] = 2;
      ways.push(Math.min(d - 2, Math.max(1, gz)) * w + Math.min(w - 2, Math.max(1, gx)));
    }
    for (let cz = Math.ceil(room.z0 / BAY) * BAY; cz <= room.z1; cz += BAY) for (let cx = Math.ceil(room.x0 / BAY) * BAY; cx <= room.x1; cx += BAY) for (let z = Math.max(0, (cz - room.z0) * Q - 1); z < Math.min(d, (cz - room.z0) * Q + 1); z++) for (let x = Math.max(0, (cx - room.x0) * Q - 1); x < Math.min(w, (cx - room.x0) * Q + 1); x++) busy[z * w + x] = 1;
    const area = w * d / Q / Q, list = set.flatMap((i) => { const n = Math.floor(i[5] + i[6] * area * (1.4 - (u?.tidy ?? .5) * .8) + r()* .9); return Array.from({ length: Math.min(n, 10) }, () => i); }).sort((a, c) => c[1] * c[2] * c[3] - a[1] * a[2] * a[3]);
    for (const [mod, iw, id, ih, where, , , solid] of list) {
      f.tried++; let ok = false;
      for (let t = 0; t < 14 && !ok; t++) {
        const turn = r() < .5, pw = Math.ceil((turn ? id : iw) * Q), pd = Math.ceil((turn ? iw : id) * Q); if (pw > w || pd > d) continue;
        let x = Math.floor(r() * (w - pw + 1)), z = Math.floor(r() * (d - pd + 1));
        if (where === 'corner') { x = r() < .5 ? 0 : w - pw; z = r() < .5 ? 0 : d - pd; } else if (where === 'wall') { if (turn) x = r() < .5 ? 0 : w - pw; else z = r() < .5 ? 0 : d - pd; }
        let free = true; for (let j = z; j < z + pd && free; j++) for (let i = x; i < x + pw; i++) if (busy[j * w + i]) { free = false; break; }
        if (!free) continue;
        for (let j = z; j < z + pd; j++) for (let i = x; i < x + pw; i++) busy[j * w + i] = 1;
        if (ways.length > 1 && !joined(busy, w, d, ways)) { for (let j = z; j < z + pd; j++) for (let i = x; i < x + pw; i++) busy[j * w + i] = 0; continue; }
        const yaw = turn ? (x === 0 ? 1 : 3) : z === 0 ? 0 : 2;
        f.props.push({ mod: modOf.get(mod)!, x: room.x0 + (x + pw / 2) / Q, y: 0, z: room.z0 + (z + pd / 2) / Q, w: turn ? id : iw, d: turn ? iw : id, h: ih, yaw, room: room.id, solid: !!solid }); ok = true;
      }
      if (!ok) f.dropped++;
    }
  }
}
const seen = new Uint8Array(1 << 14), stack = new Int32Array(1 << 14);
/** can a body 0.75 m wide get from the first way in to all the others? */
function joined(busy: Uint8Array, w: number, d: number, ways: number[]): boolean {
  const n = w * d; seen.fill(0, 0, n); const open = (c: number) => { const x = c % w, z = (c / w) | 0; if (x < 1 || z < 1 || x >= w - 1 || z >= d - 1) return false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (busy[c + j * w + i] === 1) return false; return true; };
  let top = 0; if (!open(ways[0])) return false; stack[top++] = ways[0]; seen[ways[0]] = 1;
  while (top) { const c = stack[--top]; for (const q of [c - 1, c + 1, c - w, c + w]) if (q >= 0 && q < n && !seen[q] && open(q)) { seen[q] = 1; stack[top++] = q; } }
  return ways.every((c) => seen[c]);
}

/** every room of a floor, reached on foot from the stair through the doors? */
export function reach(f: Floor): { all: number; got: number; lost: string[] } {
  const { nx, nz, grid } = f, link = new Map<number, Set<number>>(), join = (a: number, b: number) => { if (a < 0 || b < 0) return; (link.get(a) ?? link.set(a, new Set()).get(a)!).add(b); (link.get(b) ?? link.set(b, new Set()).get(b)!).add(a); };
  for (const g of f.gaps) { const m = (g.a + g.b) / 2; if (g.ax === 0) { const z = Math.floor(m); if (g.x > 0 && g.x < nx) join(grid[z * nx + g.x - 1], grid[z * nx + g.x]); } else { const x = Math.floor(m); if (g.z > 0 && g.z < nz) join(grid[(g.z - 1) * nx + x], grid[g.z * nx + x]); } }
  const start = f.rooms.find((q) => q.kind === 'stair')!.id, got = new Set([start]), q = [start]; while (q.length) for (const n of link.get(q.pop()!) ?? []) if (!got.has(n)) { got.add(n); q.push(n); }
  const real = f.rooms.filter((x) => x.kind !== 'shaft' && x.kind !== 'niche'); return { all: real.length, got: real.filter((x) => got.has(x.id)).length, lost: real.filter((x) => !got.has(x.id)).map((x) => x.kind + (f.units[x.unit]?.trade ?? '')) };
}
export function plan(f: Floor): string { // for looking at
  const g: string[][] = Array.from({ length: f.nz * 2 + 1 }, () => Array(f.nx * 4 + 1).fill(' '));
  const at = (x: number, z: number) => (x < 0 || z < 0 || x >= f.nx || z >= f.nz ? -2 : f.grid[z * f.nx + x]);
  for (let z = 0; z <= f.nz; z++) for (let x = 0; x <= f.nx; x++) { if (z < f.nz && at(x - 1, z) !== at(x, z) && (at(x, z) >= 0 || at(x - 1, z) >= 0)) g[z * 2 + 1][x * 4] = '|'; if (x < f.nx && at(x, z - 1) !== at(x, z) && (at(x, z) >= 0 || at(x, z - 1) >= 0)) for (let i = 1; i < 4; i++) g[z * 2][x * 4 + i] = '-'; }
  for (const q of f.gaps) { const m = (q.a + q.b) / 2; if (q.ax === 0) g[Math.floor(m) * 2 + 1][q.x * 4] = ' '; else for (let i = 1; i < 4; i++) g[q.z * 2][Math.floor(m) * 4 + i] = ' '; }
  for (const r of f.rooms) { const t = (r.unit >= 0 ? (r.kind === 'living' || r.kind === f.units[r.unit].trade ? f.units[r.unit].trade : r.kind) : r.kind).slice(0, (r.x1 - r.x0) * 4 - 1); [...t].forEach((c, i) => { g[r.z0 * 2 + 1][r.x0 * 4 + 1 + i] = c; }); }
  return g.map((l) => l.join('').trimEnd()).join('\n');
}
