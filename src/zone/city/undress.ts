// What the districts do without: the city's water under what they cover, the pieces that are `gone`, and every painted thing they hide. Done to the
// city's file before it is built, in the game (open.ts) and where the enemies' floors are felt (bake.ts), so that both know the same city.
import type { Packed } from '../../page/city-file';
import type { CityPiece } from '../../page/pieces';
import { drawnOf } from '../../page/drawn';
import type { Room } from '../../page/rock';
import type { CityWater } from '../../page/water';
import { CARDS, inside, spread, type Box, type Card } from './district';

const point = (x: number, y: number, z: number) => ({ x, y, z, hx: 0, hy: 0, hz: 0 });
type Row = readonly number[];
/** m: a floor is at least this wide both ways and at most this thick; so high is a wall or a post, and a low wall if it is also this long; a ledge or a
 *  beam is this long and no wire; a rail, or its post, is this long and between so thin and so slim */
const WIDE = .8, THICK = .6, POST = 1.5, HIGH = 1, LONG = 1, BEAM = 3, WIRE = .08, RAIL = .75, THIN = .04, SLIM = .15;
/** a step, or a plank of a walk: at least so deep and so wide, and the next one, as large, lies at most `on` further and `up` higher or lower */
const STEP = { deep: .2, wide: 1, on: .7, up: .45 } as const;
const treads = (r: Row): boolean => { const l = r[3]!, w = r[5]!; return r[4]! <= THICK && (l < w ? l >= STEP.deep && w >= STEP.wide : w >= STEP.deep && l >= STEP.wide); };
/** Is it part of the ground or of what holds one off an edge? `others`: the painted things round it, to tell a step from a bench */
export function holds(row: Row, others: readonly Row[]): boolean {
  const [x, y, z, l, h, w, yaw] = row as [number, number, number, number, number, number, number];
  if (h <= THICK && Math.min(l, w) >= WIDE) return true;
  if (h >= POST || (h >= HIGH && Math.max(l, w) >= LONG) || (Math.max(l, w) >= BEAM && Math.min(l, h, w) >= WIRE)) return true;
  const [thin, mid, long] = [l, h, w].sort((a, b) => a - b) as [number, number, number]; if (thin >= THIN && mid <= SLIM && long >= RAIL) return true;
  return treads(row) && others.some((o) => o !== row && o[6] === yaw && Math.abs(o[3]! - l) < .01 && Math.abs(o[5]! - w) < .01 && Math.hypot(o[0]! - x, o[2]! - z) <= STEP.on && Math.abs(o[1]! - y) <= STEP.up);
}
const railing = (r: Row): boolean => { const x = r[3]! - r[0]!, y = r[4]! - r[1]!, z = r[5]! - r[2]!; return x * x + y * y + z * z >= RAIL * RAIL; };
type Space = Parameters<typeof inside>[0];
/** how much room its body takes, turned as it stands: the same sums as in src/page/drawn.ts and spread(). An arch is left alone, and what has no body */
const roomOf = (r: Row): Space | null => { if (r[9] !== 1) return null; const a = r[6]! * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return { x: r[0]!, y: r[1]!, z: r[2]!, hx: (r[3]! * c + r[5]! * s) / 2, hy: r[4]! / 2, hz: (r[3]! * s + r[5]! * c) / 2 }; };
const roomOfBar = (r: Row): Space | null => { const is = drawnOf({ city: '', counts: { rows: 0, bars: 1 }, rows: [], bars: [r as number[]] }).solids[0]; return is ? spread(is) : null; };

/** squares of the ground, m, and how many each way: the city is 512 m wide and has 290 000 painted parts, so nearly all must fall out at the first look */
const S = 8, N = 64, square = (x: number, z: number): number => (x < -256 || z < -256 || x >= 256 || z >= 256 ? -1 : (((x + 256) / S) | 0) * N + (((z + 256) / S) | 0));
interface Square { lo: number; hi: number; boxes: Box[] }
/** which boxes reach into each square, and from what height to what height, a metre more all round */
function squares(boxes: readonly Box[]): (Square | undefined)[] {
  const all: (Square | undefined)[] = new Array(N * N).fill(undefined), of = (v: number): number => Math.min(N - 1, Math.max(0, Math.floor((v + 256) / S)));
  for (const b of boxes) for (let i = of(b.min.x - 1); i <= of(b.max.x + 1); i++) for (let k = of(b.min.z - 1); k <= of(b.max.z + 1); k++) { const q = all[i * N + k] ??= { lo: Infinity, hi: -Infinity, boxes: [] }; q.lo = Math.min(q.lo, b.min.y - 1); q.hi = Math.max(q.hi, b.max.y + 1); q.boxes.push(b); }
  return all;
}
/** Finds the boxes about a point, and says whether one of them holds it: asked 290 000 times while he waits, so the heights lie by themselves and nearly all fall out at the first look */
function finder(boxes: readonly Box[]): { at(x: number, y: number, z: number): Square | undefined; within(x: number, y: number, z: number): Square | undefined } {
  const all = squares(boxes), lo = Float64Array.from(all, (q) => q?.lo ?? Infinity), hi = Float64Array.from(all, (q) => q?.hi ?? -Infinity);
  const at = (x: number, y: number, z: number): Square | undefined => { const n = square(x, z); return n >= 0 && y >= lo[n]! && y <= hi[n]! ? all[n] : undefined; };
  return { at, within(x, y, z) { const q = at(x, y, z); if (q) for (const { min, max } of q.boxes) if (x >= min.x && x <= max.x && y >= min.y && y <= max.y && z >= min.z && z <= max.z) return q; return undefined; } };
}
/** a stall's top, m: at most so thick, and so near to the middle and the upper edge of its box */
const TOP = { thick: .08, off: .04 } as const;
const metre = (x: number, z: number): number => Math.floor(x + 256) * 1024 + Math.floor(z + 256);
/** The rule: what a district hides has no body either, or he bumps into what nobody sees. Only floors, steps, walls and railings keep theirs, for
 *  the district draws its own over them. Gives what goes, by its place in the file */
export function bodiless({ rows, bars }: { rows: readonly Row[]; bars: readonly Row[] }, cards: readonly Card[] = CARDS): { rows: Set<number>; bars: Set<number> } {
  const out = { rows: new Set<number>(), bars: new Set<number>() }, { at, within } = finder(cards.flatMap((c) => c.covers ?? [])), steps = new Map<number, Row[]>(), maybe: number[] = [];
  // (a box that hides it whole holds its middle too, and that costs less to ask)
  const covers = (q: Square, is: Space | null): boolean => { if (is) for (const b of q.boxes) if (inside(is, b)) return true; return false; };
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]!; if (!at(r[0]!, r[1]!, r[2]!)) continue; maybe.push(i);
    if (treads(r)) { const m = metre(r[0]!, r[2]!), had = steps.get(m); if (had) had.push(r); else steps.set(m, [r]); }
  }
  const round = (r: Row): Row[] => { const near: Row[] = []; if (treads(r)) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) near.push(...steps.get(metre(r[0]! + i, r[2]! + k)) ?? []); return near; };
  for (const i of maybe) { const r = rows[i]!, q = within(r[0]!, r[1]!, r[2]!); if (q && covers(q, roomOf(r)) && !holds(r, round(r))) out.rows.add(i); }
  for (let i = 0; i < bars.length; i++) {
    const r = bars[i]!, x = (r[0]! + r[3]!) / 2, y = (r[1]! + r[4]!) / 2, z = (r[2]! + r[5]!) / 2, q = within(x, y, z);
    if (q && !railing(r) && covers(q, roomOfBar(r))) out.bars.add(i);
  }
  // The top of a stall is as wide as a narrow floor. It goes with the box it lies on: 57 of them stood in the air, .9 m over the street, where nobody saw them (25 December 2026)
  const under = new Map<number, Row[]>(); for (const i of out.rows) { const r = rows[i]!, m = metre(r[0]!, r[2]!), had = under.get(m); if (had) had.push(r); else under.set(m, [r]); }
  const lies = (r: Row): boolean => { for (const a of [-TOP.off, TOP.off]) for (const b of [-TOP.off, TOP.off]) for (const u of under.get(metre(r[0]! + a, r[2]! + b)) ?? []) if (Math.hypot(u[0]! - r[0]!, u[2]! - r[2]!) <= TOP.off && Math.abs(r[1]! - r[4]! / 2 - u[1]! - u[4]! / 2) <= TOP.off) return true; return false; };
  for (const i of maybe) { const r = rows[i]!, q = r[4]! <= TOP.thick && Math.min(r[3]!, r[5]!) >= WIDE && !out.rows.has(i) ? within(r[0]!, r[1]!, r[2]!) : undefined; if (q && covers(q, roomOf(r)) && lies(r)) out.rows.add(i); }
  return out;
}

/** A room cut out of an upright block that stands square to the city: what is left of it, in up to six pieces. Null: the room does not lie in this one. (A front that the room
 *  reaches stays open; and what is left of a block of homes has windows only where a storey still fits) */
export function carve(p: CityPiece, { min, max }: Box): CityPiece[] | null {
  const q = Math.round(p.yaw / 90), over = q % 2 !== 0; if (Math.abs(p.yaw / 90 - q) > 1e-6 || (p.shape !== 'box' && p.shape !== 'homes') || p.steps || p.ends) return null;
  const [x, y, z] = p.c, hx = p.size[over ? 2 : 0] / 2, hy = p.size[1] / 2, hz = p.size[over ? 0 : 2] / 2, E = .05, a = [x - hx, y - hy, z - hz], b = [x + hx, y + hy, z + hz], lo = [min.x, min.y, min.z], hi = [max.x, max.y, max.z];
  if ([0, 1, 2].some((i) => lo[i]! < a[i]! - E || hi[i]! > b[i]! + E)) return null;
  const c = [0, 1, 2].map((i) => Math.max(lo[i]!, a[i]!)), d = [0, 1, 2].map((i) => Math.min(hi[i]!, b[i]!)), out: CityPiece[] = [], mm = (v: number): number => Math.round(v * 1000) / 1000;
  const piece = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => {
    const [w, h, l] = [mm(x1 - x0), mm(y1 - y0), mm(z1 - z0)] as [number, number, number]; if (Math.min(w, h, l) < E) return;
    out.push({ ...p, id: `${p.id}.${out.length}`, c: [mm((x0 + x1) / 2), mm((y0 + y1) / 2), mm((z0 + z1) / 2)], size: over ? [l, h, w] : [w, h, l], shape: Math.min(w, h, l) < 3 ? 'box' : p.shape });
  };
  piece(a[0]!, b[0]!, a[1]!, c[1]!, a[2]!, b[2]!); piece(a[0]!, b[0]!, d[1]!, b[1]!, a[2]!, b[2]!); piece(a[0]!, c[0]!, c[1]!, d[1]!, a[2]!, b[2]!); piece(d[0]!, b[0]!, c[1]!, d[1]!, a[2]!, b[2]!);
  piece(c[0]!, d[0]!, c[1]!, d[1]!, a[2]!, c[2]!); piece(c[0]!, d[0]!, c[1]!, d[1]!, d[2]!, b[2]!); return out;
}

/** Water of the plan that lies bare, in no district: a basin whose rim nobody ever drew. The court far below Red Door, 5 cm deep under the washing */
const DRY: readonly Box[] = [{ min: { x: 119, y: 67.9, z: -28 }, max: { x: 121, y: 68.2, z: -26 } }];
/** The upright block that holds this point begins only at that height; any other stays as it is */
export function raise(p: CityPiece, at: { x: number; y: number; z: number }, to: number): CityPiece {
  const [x, y, z] = p.c, [l, h, w] = p.size, top = y + h / 2; if ((p.shape !== 'box' && p.shape !== 'homes') || p.steps || p.ends || Math.abs(at.y - y) > h / 2 || to >= top - .5) return p; const a = p.yaw * Math.PI / 180, dx = at.x - x, dz = at.z - z;
  if (Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) > l / 2 || Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) > w / 2) return p; return { ...p, c: [x, (to + top) / 2, z], size: [l, top - to, w] };
}

/** The drums of the ring at 120 m stood right behind where its railing is now: he stepped up onto one and over it, or from one onto a table or a stall and over it. Six go 1.4 to 1.6 m to the houses, with their bodies, and three,
 *  which had something else to climb between them and the railing, go to a house's wall: its bar in the file, where that begins (x, z), and how far it goes. A bar that isn't there is left alone, for another city has other
 *  numbers. (The bicycles and tables there stay, and have a closed body: bodies/878defec/city.json) */
const MOVED: readonly (readonly [bar: number, x: number, z: number, dx: number, dz: number])[] = [
  /* drums */ [89965, 35.36, 5.62, 1.4, .3], [90011, 32.58, 17.56, 2.65, 5.64], [90130, -.63, 37.26, -.75, 1.4], [90165, -16.06, 32.17, -1.32, .91], [90238, -27.4, 19.77, -1.33, .48], [90297, -31.4, 2.72, -4.7, -2.42], [90308, -29.15, -8.22, -4.56, -1.82], [90342, -22.11, -19.21, -1.13, -.82], [90522, 29.47, -15.11, 1.19, -.74],
];
/** A bicycle stood in the opening of the ring's south landing: its bars were steps to him, and behind it he fell 20 m. It leans at a house on the same ring now, 4.6 m from the railing, whole: its first bar, where that
 *  begins (x, z), how many they are (the wheels are drawn from them), its middle, where that goes, and how far it turns, in degrees */
const PARKED: readonly (readonly [bar: number, x: number, z: number, many: number, from: readonly [number, number], to: readonly [number, number], turn: number])[] = [[90093, 13.59, 35.28, 5, [14.085, 35.13], [39.65, 9.31], 67.5]];
/** Taken away with its body, for from it he got over a railing and there is no better place near it: the first bar, where that begins (x, z), and how many they are */
const TAKEN: readonly (readonly [bar: number, x: number, z: number, many: number])[] = [
  /* a small table at the foot of the temple's stair, .6 m from the railing and 260 m over the ground */ [34867, -105.26, -23.58, 4], /* two drums of the ring: beside its south landing, and at a stall whose roof his hands reached from it */ [90092, 12.78, 35.59, 1], [90523, 28.24, -16.61, 1],
];
/** is the thing that begins with this bar the one that is meant? */
const isAt = (bars: readonly Row[], n: number, x: number, z: number): boolean => { const b = bars[n]; return !!b && Math.abs(b[0]! - x) < .02 && Math.abs(b[2]! - z) < .02; };
/** the bars of everything that is taken away */
export const taken = (bars: readonly Row[]): Set<number> => new Set(TAKEN.flatMap(([n, x, z, many]) => (isAt(bars, n, x, z) ? Array.from({ length: many }, (_, i) => n + i) : [])));
/** the same bars, with those that were moved in their new places */
export const moved = (bars: readonly Row[]): void => {
  for (const [n, x, z, dx, dz] of MOVED) if (isAt(bars, n, x, z)) (bars as Row[])[n] = bars[n]!.map((v, i) => v + (i === 0 || i === 3 ? dx : i === 2 || i === 5 ? dz : 0));
  for (const [n, x, z, many, from, to, turn] of PARKED) if (isAt(bars, n, x, z)) for (let i = n, a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); i < n + many; i++) { const b = [...bars[i]!]; for (const k of [0, 3]) { const u = b[k]! - from[0], w = b[k + 2]! - from[1]; b[k] = to[0] + u * c + w * s; b[k + 2] = to[1] - u * s + w * c; } (bars as Row[])[i] = b; }
};

/** All the openings of all the districts in one walk through the file.
 *  A cut can leave several pieces. Apply later cuts to those in file order. */
function openings(pieces: CityPiece[], cards: readonly Card[]): CityPiece[] {
  const raised = cards.flatMap((k) => k.raised ?? []), cuts = cards.flatMap((k) => k.carved ?? []);
  const houses = cards.flatMap(k => k.footprints ?? []);
  if (!raised.length && !cuts.length && !houses.length) return pieces;
  const out: CityPiece[] = [];
  const add = (p: CityPiece, start: number): void => {
    if ((p.shape === 'box' || p.shape === 'homes') && !p.steps && !p.ends) {
      // Either horizontal half-extent fits inside the larger full side,
      // even when turned. The extra metre includes the cut tolerance.
      const x = p.c[0], z = p.c[2], reach = Math.max(p.size[0], p.size[2]) + 1;
      // Some houses already give their world width and depth. Keep
      // their fronts turned toward the street, but measure the block in
      // its own axes before cutting any rooms. Match all six planes so
      // a neighbour, or an already corrected file, keeps its own size.
      if (!start && p.shape === 'homes' && Math.abs(p.yaw % 180) === 90) {
        const [w,h,d] = p.size, y = p.c[1];
        for (const { min,max } of houses) {
          if (Math.abs(x-w/2-min.x) > .001 || Math.abs(x+w/2-max.x) > .001 ||
              Math.abs(z-d/2-min.z) > .001 || Math.abs(z+d/2-max.z) > .001 ||
              Math.abs(y-h/2-min.y) > .001 || Math.abs(y+h/2-max.y) > .001) continue;
          p = { ...p, size:[d,h,w] };
          break;
        }
      }
      if (!start) for (const { at, to } of raised) {
        if (Math.abs(at.x - x) <= reach && Math.abs(at.z - z) <= reach) p = raise(p, at, to);
      }
      for (let i = start; i < cuts.length; i++) {
        const b = cuts[i]!;
        if (b.min.x < x - reach || b.max.x > x + reach || b.min.z < z - reach || b.max.z > z + reach) continue;
        const parts = carve(p, b);
        if (!parts) continue;
        for (const part of parts) add(part, i + 1);
        return;
      }
    }
    out.push(p);
  };
  for (const p of pieces) add(p, 0);
  return out;
}

/** The eleven Foundry cuts fit in a single strip a few metres wide. A
 *  slab that moves after one cut must be tested again at its new centre. */
function shorten(rows: number[][], cards: readonly Card[]): void {
  const cuts = cards.flatMap((k) => k.shortened ?? []);
  if (!cuts.length) return;
  const low = Math.min(...cuts.map((k) => k.in.min.x)), high = Math.max(...cuts.map((k) => k.in.max.x));
  for (let i = 0; i < rows.length; i++) {
    let r = rows[i]!;
    if (r[0]! < low || r[0]! > high) continue;
    for (const { in: box, by } of cuts) {
      if (!inside(point(r[0]!, r[1]!, r[2]!), box)) continue;
      const a = r[6]! * Math.PI / 180;
      r = rows[i] = [...r];
      r[0]! -= Math.sin(a) * by / 2; r[2]! -= Math.cos(a) * by / 2; r[5]! -= Math.abs(by);
    }
  }
}

export function undress({ city, drawn }: Packed, cards: readonly Card[] = CARDS): void {
  moved(drawn.bars); const lost = taken(drawn.bars);
  const land = city.land as { water?: CityWater[]; rooms?: Room[] }, cut = cards.flatMap((k) => k.rooms ?? []), gone = cards.flatMap((k) => k.gone ?? []), goes = finder(gone), plain = finder([...gone, ...cards.flatMap((k) => k.unpainted ?? [])]), bare = bodiless(drawn, cards);
  land.water = land.water?.filter(({ c }) => !DRY.some((b) => inside(point(...c), b)) && !cards.some((k) => k.covers?.some((b) => inside(point(...c), b))));
  if (cut.length) land.rooms = [...(land.rooms ?? []), ...cut];
  // (a piece takes the room it really has as it is turned: measured by its half diagonal, a long bridge or wall never fitted into the box drawn round it, and stood there unseen)
  if (gone.length) city.pieces = city.pieces.filter(({ c, size, yaw }) => { const q = goes.within(c[0], c[1], c[2]); if (!q) return true; const a = yaw * Math.PI / 180, u = Math.abs(Math.cos(a)), v = Math.abs(Math.sin(a)); return !q.boxes.some((b) => inside({ x: c[0], y: c[1], z: c[2], hx: (size[0] * u + size[2] * v) / 2, hy: size[1] / 2, hz: (size[0] * v + size[2] * u) / 2 }, b)); });
  city.pieces = openings(city.pieces, cards);
  const off = (x: number, y: number, z: number): boolean => !!plain.within(x, y, z);
  const many = drawn.rows.length, before = drawn.was, all = before?.all ?? many + drawn.bars.length, no: number[] = [], stays = (i: number): true => { no.push(before ? before.no[i]! : i); return true; };
  drawn.rows = drawn.rows.filter((r, i) => !bare.rows.has(i) && !off(r[0]!, r[1]!, r[2]!) && stays(i)); drawn.bars = drawn.bars.filter((r, i) => !bare.bars.has(i) && !lost.has(i) && !off((r[0]! + r[3]!) / 2, (r[1]! + r[4]!) / 2, (r[2]! + r[5]!) / 2) && stays(many + i)); /* (nothing hidden: every number is its own still) */ if (before || no.length < all) drawn.was = { no: Int32Array.from(no), all };
  shorten(drawn.rows, cards);
  // (both files say how many they hold, and the city does not open if that is wrong)
  city.counts.pieces = city.pieces.length; drawn.counts = { rows: drawn.rows.length, bars: drawn.bars.length };
}
