// What a stair and a rail have that a box has not: a nosing of angle iron that a hundred years of feet have polished in two tracks, a stringer that carries the steps, plates and bolts at
// the foot of every post, weld where two irons meet, and a cap on the rail a hand runs along. All of it is LAID OVER the plain boxes, which stay: nothing can be missing under it, nothing
// jumps when it comes, and what one walks on and bumps into is what it was. Nowhere is it more than 3 cm outside of them.
import type { Paint, Shape, V3 } from '../parts/shape';
import { dice } from '../stand/street';
import { BLACK, between, dye, dyed, p, painted, type RGB } from '../things/make';
import { bolt, sheet, spot, steps, used } from './wear';

/** One box of the stair as the city has it: its middle, its size along its own x, y and z, its turn about the upright, the colour of its file */
export interface Piece { no: number; x: number; y: number; z: number; l: number; h: number; w: number; yaw: number; rot?: { x: number; y: number; z: number; w: number }; tint: number; surface: number }
/** a step and how the next one lies: `down` is the end of its x that looks downhill, `rise` and `going` from this one to the next lower (m) */
export interface Tread extends Piece { down: 1 | -1; rise: number; going: number; /** the lowest number in its flight: all of a flight is made alike */ flight: number }

/** a colour of the city's file as light, the same way pages/city/look.ts reads it */
export const lightOf = (tint: number): RGB => [tint >> 16, (tint >> 8) & 255, tint & 255].map((v) => Math.min(.85, (v / 255) ** 2 * 1.2)) as unknown as RGB;

/** Which way every step goes, out of where its neighbours lie. Of two that share an edge (the city has many steps twice) one is left. A step alone is no stair and gets nothing */
/** a cube of 1 m, as one number: with a text for each, a cell of the city with its stairs took 30 ms */
const metre = (x: number, y: number, z: number): number => ((Math.floor(x) + 4096) * 8192 + Math.floor(y) + 4096) * 8192 + Math.floor(z) + 4096;
export function treads(all: readonly Piece[]): Tread[] {
  const grid = new Map<number, Piece[]>(), key = metre, out: Tread[] = [], had = new Set<string>();
  for (const s of all) { const k = key(s.x, s.y + s.h / 2, s.z), l = grid.get(k); if (l) l.push(s); else grid.set(k, [s]); }
  const root = new Map<number, number>(), of = (n: number): number => { let r = n; while (root.get(r) !== undefined && root.get(r) !== r) r = root.get(r)!; return r; };
  for (const s of [...all].sort((a, b) => a.no - b.no)) {
    const top = s.y + s.h / 2, c = Math.cos(s.yaw), n = Math.sin(s.yaw); let best: { d: number; q: Piece; along: number; up: number } | null = null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const q of grid.get(key(s.x + i, top + j, s.z + k)) ?? []) {
      const up = q.y + q.h / 2 - top, dx = q.x - s.x, dz = q.z - s.z, along = dx * c - dz * n, side = dx * n + dz * c; if (Math.abs(up) < .06 || Math.abs(up) > .42 || Math.abs(along) < .12 || Math.abs(along) > .7 || Math.abs(side) > .5) continue;
      if (Math.abs(Math.sin(q.yaw - s.yaw)) > .5) continue; const d = Math.hypot(along, up, side) + (up > 0 ? .15 : 0); if (!best || d < best.d) best = { d, q, along, up };
    }
    if (!best) continue; const down = (Math.sign(best.along) * (best.up < 0 ? 1 : -1)) as 1 | -1, ex = s.x + c * down * s.l / 2, ez = s.z - n * down * s.l / 2, edge = [ex, top, ez].map((v) => Math.round(v / .06)).join(' ');
    const a = of(s.no), b = of(best.q.no); root.set(Math.max(a, b), Math.min(a, b)); if (!root.has(Math.min(a, b))) root.set(Math.min(a, b), Math.min(a, b));
    if (had.has(edge)) continue; had.add(edge); out.push({ ...s, down, rise: Math.abs(best.up), going: Math.abs(best.along), flight: s.no });
  }
  for (const t of out) t.flight = of(t.no); return out;
}

/** one step: drawn round its own middle, its x along the stair */
export function tread(s: Shape, t: Tread, o: { phone?: boolean; /** it becomes a piece of the plain city: as-plain.ts */ plain?: boolean; /** the caller joins the stringers himself: on a stair that turns, straight ones hang free inside and gape outside */ open?: boolean } = {}): void {
  const f = dice(t.flight * 31 + 7), r = dice(t.no * 17 + 3), iron = f() < .62, tone = lightOf(t.tint), top = t.h / 2, W = t.w / 2, edge = t.l / 2, fine = !o.phone, shift = r() * 9;
  const rust = p('metal-flaking', [between(f, 1.3, 2), between(f, 1.2, 1.7), 1.3], { wet: .55, grime: .7 }), stone = p('concrete-plain', [tone[0] / .21, tone[1] / .2, tone[2] / .18].map((v) => Math.min(2, v * 1.02)) as unknown as RGB, { wet: .5, grime: .5 }), /* (a strip of steel, brown where nobody steps and bare where they do. On the pale scan: on the dark one of iron it was a black bar, and the first thing one saw of a stair) */ steel = (k: number): Paint => p(o.plain ? 'metal-shutter' : 'concrete-plain', [1.12 + .72 * k, .98 + .88 * k, .86 + 1.08 * k], { wet: .5 + .3 * k, grime: .4 - .3 * k });
  // two tracks where feet fall, one up and one down; and one worn deepest of all where the stair is narrow
  const tracks = t.w > 1.6 ? [-W * .42, W * .42] : [0], feet = (x: number): number => tracks.reduce((q, a) => Math.max(q, spot(x, 0, [a, 0], Math.min(.55, W * .7))), 0), paint = (x: number, y: number): Paint => { const k = feet(x), lip = Math.exp(-Math.max(0, y) / .03); const worn = k * (.45 + .55 * lip); return iron ? steel(worn) : used(stone, 1 + .3 * worn, -.4 * worn, .3 * worn); };
  const xs = steps(-W + .015, W - .015, fine ? 10 : 4), deep = .04, lift = iron ? .005 : .003, out = iron ? .005 : .006, high = iron ? .018 : .024;
  s.at([0, 0, 0], t.down > 0 ? 90 : -90, () => { // now +z looks downhill, x runs across
    const Y = top + lift, Z = edge + out; s.at([0, Y, Z - .004], 0, () => sheetLying(s, xs, [0, .012, deep], paint, shift));
    sheet(s, xs, [Y - high, Y - .004], (x, y) => paint(x, (Y - y) * .4), { z: () => Z, shift, top: Y, base: Y - high }); s.quad([xs[0]!, Y - .004, Z], [xs.at(-1)!, Y - .004, Z], [xs.at(-1)!, Y, Z - .004], [xs[0]!, Y, Z - .004], paint(tracks[0]!, 0));
    s.quad([xs[0]!, Y - high, edge], [xs.at(-1)!, Y - high, edge], [xs.at(-1)!, Y - high, Z], [xs[0]!, Y - high, Z], dye(stone, .45)); // its underside throws the riser into shade
    if (iron && fine) { for (const x of [-W * .8, -W * .1, W * .1, W * .8]) s.box([x - .009, Y, Z - .025], [x + .009, Y + .0015, Z - .011], used(rust, .8), { skip: 'y' }); }
    // two grooves, the only dark in it
    for (let i = 0; i < (fine ? 2 : 1); i++) s.quad([-W + .03, Y + .0008, Z - .013 - i * .013], [W - .03, Y + .0008, Z - .013 - i * .013], [W - .03, Y + .0008, Z - .017 - i * .013], [-W + .03, Y + .0008, Z - .017 - i * .013], dye(stone, .3));
    // what the broom never gets: dirt in the corner under the next riser, and at both ends
    const back = edge - t.going; if (fine && back > -edge - .2) { const y = top + .0015, d = dyed([.05, .045, .038], { wet: .6, grime: 1 }); s.quad([-W, y, back + .035], [W, y, back + .028], [W, y, back - .01], [-W, y, back - .01], d); }
    if (o.open) return;
    // the stringer: this step's piece of it, on both sides
    const H = .2, G = t.going, R = t.rise, k = R / G, sheetIron = p('metal-flaking', [1.25, 1.2, 1.2], { wet: .5, grime: .9 }), yAt = (z: number): number => top - (z - edge) * k + .03;
    for (const a of [-1, 1]) { const x = a * (W + .012), z0 = edge - G, z1 = edge, X = a * (W + .03), turn = <T>(l: readonly [T, T, T, T]): readonly [T, T, T, T] => (a > 0 ? l : [l[1], l[0], l[3], l[2]]), face = (l: readonly [V3, V3, V3, V3], q: Paint): void => { const [m, n, u, v] = turn(l); s.quad(m, n, u, v, q); };
      face([[x, yAt(z1) - H, z1], [x, yAt(z0) - H, z0], [x, yAt(z0), z0], [x, yAt(z1), z1]], sheetIron);
      face([[X, yAt(z1) - .012, z1], [X, yAt(z0) - .012, z0], [X, yAt(z0), z0], [X, yAt(z1), z1]], dye(sheetIron, 1.1)); face([[X, yAt(z1), z1], [X, yAt(z0), z0], [a * (W - .002), yAt(z0), z0], [a * (W - .002), yAt(z1), z1]], dye(sheetIron, 1.15));
      face([[X, yAt(z1) - H, z1], [X, yAt(z0) - H, z0], [X, yAt(z0) - H + .012, z0], [X, yAt(z1) - H + .012, z1]], dye(sheetIron, .9)); face([[a * W, yAt(z1) - H, z1], [a * W, yAt(z0) - H, z0], [X, yAt(z0) - H, z0], [X, yAt(z1) - H, z1]], dye(sheetIron, .5));
      if (fine) for (const z of [edge - G * .3, edge - G * .7]) s.at([x, yAt(z) - H * .5, z], a * 90, () => bolt(s, [0, 0, 0], .011, used(sheetIron, .8))); }
  });
}
/** a piece of a stringer, from the corner of one step to the same corner of the next one up: both on the nosings' height, both already outside the steps. `out`: the way it faces, level, at each end */
export interface Side { a: V3; b: V3; outA: V3; outB: V3; right: boolean }

/** The stringers of a list of steps. Neighbours share their ends to the millimetre, also where a stair turns. Inside a tight turn, where the steps meet in one point, there is none */
export function sidesOf(all: readonly Tread[]): Side[] {
  const by = new Map<number, Tread[]>(), order = new Map<Tread, number>(all.map((t, i) => [t, i])), top = (t: Tread): number => t.y + t.h / 2, out: Side[] = []; 
  const down = (t: Tread): [number, number] => [Math.cos(t.yaw) * t.down, -Math.sin(t.yaw) * t.down], nose = (t: Tread): [number, number] => { const [x, z] = down(t); return [t.x + x * t.l / 2, t.z + z * t.l / 2]; };
  for (const t of all) { const [x, z] = nose(t), k = metre(x, top(t), z); (by.get(k) ?? by.set(k, []).get(k)!).push(t); }
  /* (less than .8 m from nose to nose: it lies in this cube of a metre or in one beside it. In the order they were given, so that of two equally near ones it is always the same) */
  const round = (x: number, y: number, z: number): Tread[] => { const l: Tread[] = []; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const q = by.get(metre(x + i, y, z + k)); if (q) l.push(...q); } return l.length > 1 ? l.sort((a, b) => order.get(a)! - order.get(b)!) : l; };
  const next = (t: Tread): Tread | undefined => { const [x, z] = nose(t), [dx, dz] = down(t); let best: Tread | undefined, least = .8; for (const k of [0, 1]) for (const u of round(x, Math.floor(top(t)) + k, z)) { const up = top(u) - top(t); if (up < .06 || up > .42) continue; const [ux, uz] = nose(u), [ex, ez] = down(u), far = Math.hypot(ux - x, uz - z) + up; if (far < least && dx * ex + dz * ez > .6 && (ux - x) * dx + (uz - z) * dz < -.05) { least = far; best = u; } } return best; };
  const over = new Map(all.map((t) => [t, next(t)])), push = new Map<Tread, [number, number]>(), corner = (t: Tread, e: 1 | -1): { at: V3; way: V3 } => { const [dx, dz] = down(t), [x, z] = nose(t), way: V3 = [dz * e, 0, -dx * e]; return { at: [x + way[0] * t.w / 2, top(t), z + way[2] * t.w / 2], way }; };
  // (where a stair turns the lower step's side stands out beyond the next corner: so far has the stringer to stand off)
  for (const [t, u] of over) if (u) for (const [i, e] of [[0, -1], [1, 1]] as const) { const [dx, dz] = down(t), a = corner(t, e), b = corner(u, e), g = Math.hypot(b.at[0] - a.at[0], b.at[2] - a.at[2]), d = (a.at[0] - dx * g - b.at[0]) * b.way[0] + (a.at[2] - dz * g - b.at[2]) * b.way[2], p = push.get(u) ?? [0, 0]; p[i] = Math.min(.05, Math.max(0, d)); push.set(u, p); }
  for (const [t, u] of over) if (u) for (const [i, e] of [[0, -1], [1, 1]] as const) {
    const end = (q: Tread): { at: V3; way: V3 } => { const { at, way } = corner(q, e), k = .012 + (push.get(q)?.[i] ?? 0); return { at: [at[0] + way[0] * k, at[1], at[2] + way[2] * k], way }; }, a = end(t), b = end(u), flat = Math.hypot(b.at[0] - a.at[0], b.at[2] - a.at[2]);
    if (flat > .12 && flat < .8) out.push({ a: a.at, b: b.at, outA: a.way, outB: b.way, right: e > 0 });
  }
  return out;
}
const PLATE = painted([.045, .1, .08], { wet: .6, grime: .75 }), HIGH = .2, OVER = .03, THICK = .014;
/** draws one, in the city's own metres. `cheap`: from afar two faces are enough. `plate`: its paint */
export function side(s: Shape, { a, b, outA, outB, right }: Side, cheap: boolean, plate: Paint = PLATE): void {
  const p = (e: V3, w: V3, up: number, k: number): V3 => [e[0] + w[0] * k, e[1] + up, e[2] + w[2] * k], face = (q: readonly [V3, V3, V3, V3], paint: Paint): void => { if (right) s.quad(q[0], q[1], q[2], q[3], paint); else s.quad(q[1], q[0], q[3], q[2], paint); }, lo = OVER - HIGH;
  face([p(a, outA, lo, THICK), p(b, outB, lo, THICK), p(b, outB, OVER, THICK), p(a, outA, OVER, THICK)], plate); face([p(a, outA, OVER, THICK), p(b, outB, OVER, THICK), p(b, outB, OVER, -.03), p(a, outA, OVER, -.03)], dye(plate, 1.25)); if (cheap) return;
  face([p(a, outA, lo, -.03), p(b, outB, lo, -.03), p(b, outB, lo, THICK), p(a, outA, lo, THICK)], dye(plate, .5));
  // (its other face, over the ends of the steps)
  face([p(b, outB, lo, -.001), p(a, outA, lo, -.001), p(a, outA, OVER, -.001), p(b, outB, OVER, -.001)], plate);
  const turn = Math.atan2(outA[0], outA[2]) * 180 / Math.PI; for (const t of [.3, .7]) { const m = a.map((v, i) => v + (b[i]! - v) * t) as unknown as V3; s.at(p(m, outA, OVER - HIGH / 2, THICK), turn, () => bolt(s, [0, 0, 0], .011, dye(plate, 1.1))); }
}
/** a sheet on its back: its up runs away from +z, uphill */
function sheetLying(s: Shape, xs: readonly number[], ys: readonly number[], paint: (x: number, y: number) => Paint, shift: number): void {
  const ids = ys.map((y) => xs.map((x) => s.point([x, 0, -y], [0, 1, 0], x + shift, y, paint(x, y)))); for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < xs.length; i++) { const a = ids[j]![i]!, b = ids[j]![i + 1]!, c = ids[j + 1]![i + 1]!, d = ids[j + 1]![i]!; s.tri(a, b, c); s.tri(a, c, d); }
}

/** (a tint ends at 2: on the dark scan of iron a bright red lost its red there and became purple. Such a paint lies on a paler scan) */
const ironOf = (tint: number): Paint => { const c = lightOf(tint); return Math.max(c[0] * 6, c[1] * 4.2, c[2] * 9) <= 2 ? painted(c, { wet: .5, grime: .5 }) : p('concrete-plain', [c[0] / .21, c[1] / .2, c[2] / .18].map((v) => Math.min(2, v)) as unknown as RGB, { wet: .45, grime: .25 }); };
/** The head of a post, drawn round its middle; and its foot, a plate with four bolts, only where `stands` says that it ends ON its floor. Of the plain city's 9,640 posts 8,078 end inside it, 5 to 60 cm deep and near
 *  its edge: there the plate came out through the side of the concrete as red shards (25 December 2026) */
export function postEnds(s: Shape, q: Piece, o: { phone?: boolean; stands?: boolean } = {}): void {
  // (a bar's length is its own x: the caller has turned it upright, so here y is up)
  const t = Math.max(q.h, q.w), low = -q.l / 2, high = q.l / 2, c = ironOf(q.tint), plateOf = used(c, .8, .2), d = t * .5 + .045, r = dice(q.no * 13 + 5); weld(s, high - .004, t * .5, .012, -1, c); if (!o.stands) return;
  weld(s, low + .008, t * .5, .016, 1, c); s.box([-d, low, -d], [d, low + .008, d], plateOf, { bevel: o.phone ? 0 : .002, skip: 'y' });
  if (!o.phone) for (const a of [-1, 1]) for (const b of [-1, 1]) if (r() > .08) standing(s, [a * (d - .016), low + .008, b * (d - .016)], .0085);
}
/** a bead of weld round a square iron of half width `a`, `h` high, thick where it begins */
function weld(s: Shape, y: number, a: number, h: number, way: 1 | -1, c: Paint): void { const q = used(c, .55, .3), A = a + h * .9, Y = y + way * h; for (let k = 0; k < 4; k++) s.at([0, 0, 0], k * 90, () => { if (way > 0) s.quad([-A, y, A], [A, y, A], [a, Y, a], [-a, Y, a], q); else s.quad([-a, Y, a], [a, Y, a], [A, y, A], [-A, y, A], q); }); }
/** a bolt that stands on a plate */
function standing(s: Shape, [x, y, z]: V3, r: number): void { const at = (k: number, h: number): V3 => [x + Math.cos(k * Math.PI / 3) * r, y + h, z - Math.sin(k * Math.PI / 3) * r], q = p('metal-flaking', [1.6, 1.4, 1.3], { wet: .5, grime: .6 }), top: number[] = []; for (let k = 0; k < 6; k++) { s.quad(at(k, 0), at(k + 1, 0), at(k + 1, r * 1.1), at(k, r * 1.1), q); top.push(s.point(at(k, r * 1.1), [0, 1, 0], k * .01, 0, q)); } for (let k = 1; k < 5; k++) s.tri(top[0]!, top[k]!, top[k + 1]!); }

/** the cap a hand runs along, over a top rail: round above, its paint gone along the middle where all hands go. Along x, round the bar's own middle; `up` is the way that is up for it */
export function railCap(s: Shape, q: Piece, o: { phone?: boolean } = {}): void {
  const t = q.h / 2, w = q.w / 2 + .009, L = q.l / 2, c = ironOf(q.tint), n = o.phone ? 4 : 7, ring = [[-w, -t * .35], ...steps(0, Math.PI, n).map((a) => [-Math.cos(a) * w, t * .55 + Math.sin(a) * (t * .45 + .012)]), [w, -t * .35]] as [number, number][], along = steps(-L, L, Math.min(12, Math.max(1, Math.round(q.l / .5)))), r = dice(q.no * 7 + 1), gone = along.map(() => between(r, .35, 1));
  const ids = along.map((x, i) => ring.map(([z, y], j) => { const a = ring[Math.max(0, j - 1)]!, b = ring[Math.min(ring.length - 1, j + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, N: V3 = [0, (b[0] - a[0]) / l, -(b[1] - a[1]) / l], k = Math.max(0, N[1]) ** 2 * gone[i]!; return s.point([x, y, z], N, x, j * .02, used(c, 1 + 1.1 * k, -.5 * k, .4 * k)); }));
  for (let i = 0; i + 1 < along.length; i++) for (let j = 0; j + 1 < ring.length; j++) { const a = ids[i]![j]!, b = ids[i + 1]![j]!, e = ids[i + 1]![j + 1]!, d = ids[i]![j + 1]!; s.tri(a, e, b); s.tri(a, d, e); }
  // closed at both ends, and from below
  for (const [x, way] of [[-L, -1], [L, 1]] as const) { const e = ring.map(([z, y]) => s.point([x, y, z], [way, 0, 0], z, y, dye(c, .8))); for (let j = 1; j + 1 < e.length; j++) if (way > 0) s.tri(e[0]!, e[j + 1]!, e[j]!); else s.tri(e[0]!, e[j]!, e[j + 1]!); }
  for (const a of [-1, 1]) { const z = a * w, y = -t * .35; if (a > 0) s.quad([-L, y, a * q.w / 2], [L, y, a * q.w / 2], [L, y, z], [-L, y, z], BLACK, { normal: [0, -1, 0] }); else s.quad([-L, y, z], [L, y, z], [L, y, a * q.w / 2], [-L, y, a * q.w / 2], BLACK, { normal: [0, -1, 0] }); }
}

/** For a stair out of a list of boxes, as the districts bake theirs (src/districts/station-road/stair.ts: x, y, z, length, height, width, degrees, kind; 2 is a step): lays nosings, stringers
 *  and dirt over its steps. One line behind the boxes there does it for every district that has such a stair */
export function overSteps(s: Shape, boxes: readonly (readonly number[])[], o: { tint?: number; phone?: boolean } = {}): number {
  const all = boxes.flatMap(([x, y, z, l, h, w, yaw, kind], no) => (kind === 2 ? [{ no, x: x!, y: y!, z: z!, l: l!, h: h!, w: w!, yaw: yaw! * Math.PI / 180, tint: o.tint ?? 0x99907e, surface: 0 }] : [])), found = treads(all);
  for (const t of found) s.at([t.x, t.y, t.z], t.yaw * 180 / Math.PI, () => tread(s, t, o)); return found.length;
}
