// The stair street behind the temple: five terraces of eight metres on the empty deck at 180, over Temple Street, with the gorge behind its eastern houses. Two doors to a terrace, ten in all, and a nail beside each.
// Told in its own measure: s metres up the street from the deck's northern edge, t metres across it to the rock (- is to the gorge), `up` over the deck.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';

export const DECK = 180;
const O = [-127.9, -.8] as const, D = [-.524, .852] as const, R = [-.852, -.524] as const;
export const spot = (s: number, t: number, up = 0): V3 => [O[0] + D[0] * s + R[0] * t, DECK + up, O[1] + D[1] * s + R[1] * t];
/** what lies there in the city, in the street's own measure */
export const local = (x: number, z: number): { s: number; t: number } => ({ s: (x - O[0]) * D[0] + (z - O[1]) * D[1], t: (x - O[0]) * R[0] + (z - O[1]) * R[1] });
/** degrees for `Shape.at`: +x goes up the street, +z to the rock */ export const TURN = Math.atan2(-D[1], D[0]) * 180 / Math.PI;
/** facings (radians): up and down the street, to the rock and to the gorge */
export const UPWARD = Math.atan2(D[0], D[1]), DOWNWARD = UPWARD + Math.PI, ROCK = Math.atan2(R[0], R[1]), GORGE = ROCK + Math.PI;

/** five flights of six steps, each with a level piece above it */
export const FIRST = 5, STEPS = 6, TREAD = .4, FLIGHT = STEPS * TREAD, LEVEL = 5.6, TERRACE = FLIGHT + LEVEL, N = 5, RISE = .95, END = FIRST + N * TERRACE;
/** half the street, how deep the houses are, how high their roofs lie over their own street */
export const HALF = 2.7, DEEP = 4.6, BACK = HALF + DEEP, STOREY = 3.55;
export const levelOf = (k: number): number => (k + 1) * RISE;
export const terraceAt = (s: number): number => Math.min(N - 1, Math.max(0, Math.floor((s - FIRST) / TERRACE)));
/** the street under him, over the deck */
export const ground = (s: number): number => { if (s < FIRST) return 0; const k = terraceAt(s), into = s - FIRST - k * TERRACE; return into >= FLIGHT ? levelOf(k) : k * RISE + RISE / STEPS * (Math.floor(into / TREAD) + 1); };
export const roofOf = (k: number): number => levelOf(k) + STOREY;
/** both rows' roofs, over the deck */ export const roofAt = (s: number): number => roofOf(terraceAt(s));

const ASIDE = 1.6;
/** the ten doors, from the street's foot up: s, and on which side (1 the rock) */
export const DOORS: readonly { s: number; side: 1 | -1; k: number }[] = Array.from({ length: N }, (_, k) => [{ s: FIRST + k * TERRACE + FLIGHT + 1.7, side: 1 as const, k }, { s: FIRST + k * TERRACE + FLIGHT + (k === N - 1 ? 2.3 : 3.7), side: -1 as const, k }]).flat();
/** the tenth: one can go in */
export const TENTH = DOORS[9]!;
/** three doors more, which are no homes: rooms one can go into (indoors.ts). s of the door, and how far the room lies beside it; `from`, `to`: the bare piece of wall round it, on its terrace */
export const ROOMS: readonly { k: number; side: 1 | -1; s: number; aside: number; from: number; to: number }[] = ([[0, 1], [2, 1], [3, -1]] as const).map(([k, side]) => { const s = FIRST + k * TERRACE; return side > 0 ? { k, side, s: s + 6.95, aside: ASIDE, from: s + 5.35, to: s + TERRACE } : { k, side, s: s + 3.55, aside: 0, from: s + FLIGHT, to: s + 5.3 }; });
/** the nail beside a door, 1.72 m over its sill */
export const nailAt = (n: number): V3 => { const d = DOORS[n]!; return spot(d.s + .98, d.side * (HALF - .03), levelOf(d.k) + 1.72); };
/** the room behind it: from, to, its back wall, and its ceiling over the floor */
export const ROOM = { s0: TENTH.s - 1.5, s1: TENTH.s + 1.9, front: -HALF - .2, back: -6.6, up: levelOf(N - 1), high: 2.75, chair: { s: TENTH.s + .15, t: -5.6 } } as const;

/** the open iron stair at the street's upper end, from before the tenth house up to the roof on the rock's side */
export const STAIR = { s0: END - 1.55, s1: END - .35, t0: -1.1, t1: HALF, steps: 14 } as const;
/** the boards over the street from roof to roof */ export const PLANKS = { s: FIRST + TERRACE + 4.2, wide: 1.7, k: 1 } as const;
/** chimneys on the roofs: s, t, half along the street, half across */
export const STACKS: readonly (readonly [number, number, number, number])[] = [[36.4, 4.05, .4, 1.05], [28.2, 6.1, .4, .95], [20.6, 4.1, .4, 1.1], [27.6, -5.2, .4, 1.1]];
/** where the houses end on the roofs' outer sides stands a low wall */ export const PARAPET = { high: .95, thick: .16 } as const;
/** the ridge he sits on in the end: a skylight, as high as a chair */ export const RIDGE = { s: 23.6, t: -5.7, hs: .75, ht: .5, high: .44 } as const;
/** what helps one up from roof to roof: a sill along the wall of the next one, half its height */
export const SILL = { deep: .5, high: RISE / 2 } as const;

// ---------------------------------------------------------------- the way to it
/** from the end of the public stair's street at 180 along the deck, city metres: the middle of a lane between a fence of old doors and a railing */
export const LANE: readonly (readonly [number, number])[] = [[-129.4, -30.9], [-133.6, -26.4], [-135.8, -18], [-138.2, -9.4], [-138.6, -5.4]];
export const LANE_HALF = 2.2; /** its slabs begin further back, over the end of the public stair's own floor */ export const JOIN = [-126.6, -33.9] as const;
/** where the lane meets the public stair */ export const GATE = { x: -129.65, z: -31.05, facing: Math.PI * 3 / 4, wide: 4.6 } as const;

// ---------------------------------------------------------------- bodies
const rot = (deg: number): NonNullable<Solid['rot']> => ({ x: 0, y: Math.sin(deg * Math.PI / 360), z: 0, w: Math.cos(deg * Math.PI / 360) });
/** a box in the street's own measure: s, t and up, from and to */
export const box = (tone: Solid['tone'], s0: number, s1: number, y0: number, y1: number, t0: number, t1: number, more: Partial<Solid> = {}): Solid => { const [x, y, z] = spot((s0 + s1) / 2, (t0 + t1) / 2, (y0 + y1) / 2); return { tone, x, y, z, hx: (s1 - s0) / 2, hy: (y1 - y0) / 2, hz: (t1 - t0) / 2, rot: rot(TURN), ...more }; };
/** a wall from one point of the city to another, so high, so thick */
const wall = ([ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], y0: number, y1: number, thick: number, more: Partial<Solid> = {}): Solid => ({ tone: 'wall', x: (ax + bx) / 2, y: DECK + (y0 + y1) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + .03, hy: (y1 - y0) / 2, hz: thick / 2, rot: rot(Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI), ...more });
/** both edges of the lane: the gorge's, and the rock's */
export const EDGES: readonly [readonly (readonly [number, number])[], readonly (readonly [number, number])[]] = (() => {
  const side = (k: number): (readonly [number, number])[] => LANE.map(([x, z], i) => { const a = LANE[Math.max(0, i - 1)]!, b = LANE[Math.min(LANE.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as const; return [x + u[1] * k, z - u[0] * k] as const; });
  const p = (s: number, t: number): readonly [number, number] => { const [x, , z] = spot(s, t); return [x, z]; };
  // (the gorge's side ends at the forecourt's edge, the other one at the first house's corner)
  return [[...side(LANE_HALF), p(.25, BACK + .5)], [...side(-LANE_HALF), p(FIRST, BACK + .1)]];
})();
const HOLDS = 4.6;
/** the unseen edge over a railing or a low wall that holds him on foot, and him alone (src/core/physics.ts, `edge`); `inside` is a place on his side of it */
const guard = (q: Solid, low: number, [x, z]: readonly [number, number]): Solid => { const yaw = 2 * Math.atan2(q.rot!.y, q.rot!.w), top = q.y + q.hy; return { ...q, y: top + (HOLDS - low) / 2, hy: HOLDS / 2, hz: .05, edge: (q.x - x) * Math.sin(yaw) + (q.z - z) * Math.cos(yaw) > 0 ? 1 : -1 }; };
export const FENCE = 2.7, RAIL = 1.1;
/** the forecourt's railings over the gorge: along the deck's edge, and at its eastern end */
export const RAILS: readonly (readonly [readonly [s: number, t: number], readonly [s: number, t: number]])[] = [[[.25, BACK + .5], [.25, 0]], [[.25, 0], [.25, -BACK]], [[.25, -BACK], [FIRST, -BACK]]];
export function solids(): Solid[] {
  const at = (s: number, t: number): readonly [number, number] => { const [x, , z] = spot(s, t); return [x, z]; }, out: Solid[] = [];
  // the forecourt and the lane, laid over the deck's seams
  out.push(box('floor', .1, FIRST, -.3, .03, -BACK - .1, BACK + 2.4));
  [LANE[0]!, ...LANE.slice(1)].forEach((b, i) => { const a = i ? LANE[i - 1]! : JOIN; out.push({ ...wall(a, b, -.3, .03, LANE_HALF * 2 + .3), tone: 'floor' }); }); out.push({ ...wall(LANE.at(-1)!, at(2.6, BACK), -.3, .028, LANE_HALF * 2 + .3), tone: 'floor' });
  // the street, terrace by terrace
  for (let k = 0; k < N; k++) {
    const s = FIRST + k * TERRACE; for (let i = 0; i < STEPS; i++) out.push(box('floor', s + i * TREAD, s + (i + 1) * TREAD, -.2, k * RISE + RISE / STEPS * (i + 1), -HALF, HALF));
    out.push(box('floor', s + FLIGHT, s + TERRACE, -.2, levelOf(k), -HALF, HALF));
    // the houses: whole ones, but for the tenth, which has a room
    for (const side of [1, -1] as const) { const t0 = side > 0 ? HALF : -BACK, t1 = side > 0 ? BACK : -HALF; if (k < N - 1 || side > 0) out.push(box('wall', s, s + TERRACE, -.2, roofOf(k), t0, t1)); }
    if (k) for (const side of [1, -1]) out.push(box('floor', s - SILL.deep, s, roofOf(k - 1), roofOf(k - 1) + SILL.high, side > 0 ? HALF + .1 : -BACK + .1, side > 0 ? BACK - .1 : -HALF - .1));
    for (const side of [1, -1]) { const q = box('wall', s, s + TERRACE, roofOf(k), roofOf(k) + PARAPET.high, side * BACK - PARAPET.thick / 2, side * BACK + PARAPET.thick / 2); out.push(q, guard(q, 0, at(s + 4, 0))); }
  }
  // the tenth house: solid round its room
  const s = FIRST + (N - 1) * TERRACE, e = s + TERRACE, y = ROOM.up, top = roofOf(N - 1); out.push(box('wall', s, ROOM.s0, -.2, top, -BACK, -HALF), box('wall', ROOM.s1, e, -.2, top, -BACK, -HALF), box('wall', ROOM.s0, ROOM.s1, -.2, top, -BACK, ROOM.back), box('floor', ROOM.s0, ROOM.s1, -.2, y, ROOM.back, -HALF), box('floor', ROOM.s0, ROOM.s1, y + ROOM.high, top, ROOM.back, -HALF),
    box('wall', ROOM.s0, TENTH.s - .55, y, top, -HALF - .2, -HALF), box('wall', TENTH.s + .55, ROOM.s1, y, top, -HALF - .2, -HALF), box('wall', TENTH.s - .55, TENTH.s + .55, y + 2.1, top, -HALF - .2, -HALF));
  // the house that ends the street, and the iron stair before it; on the roofs a wall where they end above and below
  out.push(box('wall', END, END + 4, -.2, levelOf(N - 1) + 7.4, -BACK, BACK)); const { s0, s1, t0, t1, steps } = STAIR; for (let i = 0; i < steps; i++) out.push(box('floor', s0, s1, y + STOREY * i / steps - .02, y + STOREY * (i + 1) / steps, t0 + (t1 - t0) * i / steps, t0 + (t1 - t0) * (i + 1) / steps));
  out.push(box('wall', s0 - .06, s0, y, y + STOREY + .9, t0 + 1.2, t1 - .02));
  for (const side of [1, -1]) out.push(box('wall', FIRST, FIRST + .16, roofOf(0), roofOf(0) + PARAPET.high, side > 0 ? HALF : -BACK, side > 0 ? BACK : -HALF));
  { const h = roofOf(PLANKS.k); out.push(box('floor', PLANKS.s - PLANKS.wide / 2, PLANKS.s + PLANKS.wide / 2, h - .08, h + .02, -HALF - .3, HALF + .3)); }
  for (const [a, b, hs, ht] of STACKS) { const h = roofAt(a); out.push(box('wall', a - hs, a + hs, h, h + 1.9, b - ht, b + ht)); }
  { const h = roofAt(RIDGE.s); out.push(box('wall', RIDGE.s - RIDGE.hs, RIDGE.s + RIDGE.hs, h, h + RIDGE.high, RIDGE.t - RIDGE.ht, RIDGE.t + RIDGE.ht)); }
  // the lane's two sides and the forecourt's railings
  const [left, right] = EDGES; for (let i = 0; i + 1 < left.length; i++) { const q = wall(left[i]!, left[i + 1]!, 0, RAIL, .08); out.push(q, guard(q, 0, LANE[Math.min(i, LANE.length - 1)]!)); }
  for (let i = 0; i + 1 < right.length; i++) out.push(wall(right[i]!, right[i + 1]!, 0, FENCE, .16));
  for (const [a, b] of RAILS) { const q = wall(at(...a), at(...b), 0, RAIL, .08); out.push(q, guard(q, 0, at(3, 0))); }
  return out;
}
/** the whole of it, seen from above */
export const OUTLINE: readonly (readonly [number, number])[] = (() => { const p = (s: number, t: number): readonly [number, number] => { const [x, , z] = spot(s, t); return [x, z]; }; return [[-127.8, -29.2], [-131.5, -32.9], [-142.5, -24], [-143, -4], p(8, BACK + 3), p(END + 4, BACK + .5), p(END + 4, -BACK - .5), p(0, -BACK - .5), p(-.2, BACK - 2), [-134.5, -8], [-131, -22]]; })();
