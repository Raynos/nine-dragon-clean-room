// The Tea Terraces (part of D20): south of the last lawn the hill goes down in four white steps round a wide open place, like the seats of a theatre, and the whole of it looks west, over the
// city and into the low sun. Measures. A terrace is a ring round one middle, cut into slices; in a slice x runs along the terrace (more is farther south), and z from its back wall to its edge.
//
//   in from the last lawn     through its south end, over the flower garden, on to the top terrace
//   from terrace to terrace   a stair against the wall, once in the south, once in the north
//   the water                 out of a copper pot as large as a house, down over every wall into the pond on the open place
//   by the hook               from the top terrace's north end up the drying tower
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import { MIDDLE as LAWN } from '../cloud-gardens/last';
import { block, on, slope, type Deck } from '../mill-roofs/plan';
import { RIM_GAP, STANDS as SKY } from '../sky-cable/gap';

export { block, on, slope, type Deck };
/** the middle of all rings; each terrace's back wall (m from there), the last one the open place's own edge; its floor; the first slice's beginning and the last one's end (degrees) */
export const MID = { x: 217, z: 9 } as const, R = [32.5, 27.25, 22, 16.75, 11.5] as const, FLOOR = [422, 417.5, 413, 408.5, 404] as const, FROM = 10, TO = -125;
/** how many slices a terrace has: an odd number, so that the water runs down through the middle of one */ export const MANY = [15, 11, 9, 7] as const;
export const DEEP = 5.25, THICK = 0.5, DROP = 4.5, RINGS = [0, 1, 2, 3] as const, WATER = -57.5;
const RAD = Math.PI / 180, wide = (k: number): number => (FROM - TO) / MANY[k]!;
/** a frame at the angle `t`, `r` m from the middle; its z looks to the middle */
export const at = (t: number, r: number, y: number): Deck => ({ x: MID.x - r * Math.sin(t * RAD), z: MID.z - r * Math.cos(t * RAD), turn: t, hx: 0, hz: 0, y });
export const angle = (k: number, n: number): number => FROM - wide(k) * (n + .5);
/** half of a slice's length at z */
export const half = (k: number, z: number): number => Math.tan(wide(k) / 2 * RAD) * (R[k]! - z);
export const deck = (k: number, n: number): Deck => ({ ...at(angle(k, n), R[k]!, FLOOR[k]!), hx: half(k, 0), hz: DEEP });
export const slices = (k: number): number[] => Array.from({ length: MANY[k]! }, (_, i) => i), middle = (k: number): number => (MANY[k]! - 1) / 2;
/** the open place: a round floor of so many sides */
export const SIDES = 16, side = (n: number): Deck => ({ ...at(FROM - (n + .5) * 360 / SIDES, R[4], FLOOR[4]), hx: Math.tan(Math.PI / SIDES) * R[4], hz: 0 });

/** Stairs: they come up to terrace k - 1 along its wall, `up` 1 towards more x. Their own frame is at the wall; x of the foot and of the head, and the landing at the head */
export interface Flight { k: number; t: number; up: 1 | -1 }
export const FLIGHTS: readonly Flight[] = [{ k: 1, t: -86, up: 1 }, { k: 2, t: -27, up: -1 }, { k: 3, t: -91, up: 1 }, { k: 4, t: -14, up: 1 }];
export const RUN = 3.6, LANDING = 1.7, OUT = [.55, 2.05] as const, flight = (f: Flight): Deck => at(f.t, R[f.k]!, FLOOR[f.k]!);
/** where he steps off a stair on to terrace k: the angles between which nothing stands at its edge */
export const heads = FLIGHTS.map((f) => { const r = R[f.k]!, a = f.t - f.up * Math.atan2(RUN - .1, r) / RAD, b = f.t - f.up * Math.atan2(RUN + LANDING + .1, r) / RAD; return { k: f.k - 1, from: Math.max(a, b), to: Math.min(a, b) }; });
/** the angles which a stair takes up along the wall of the terrace it stands on */
export const feet = FLIGHTS.map((f) => { const r = R[f.k]!, a = Math.atan2(RUN + LANDING + .4, r) / RAD, b = Math.atan2(RUN + .3, r) / RAD; return { k: f.k, from: f.t + (f.up > 0 ? b : a), to: f.t - (f.up > 0 ? a : b) }; });
/** pieces of terrace k's slice n along x at z, without what `free` names (angles) */
export function pieces(k: number, n: number, z: number, free: readonly { from: number; to: number }[], end = 0): (readonly [number, number])[] {
  const h = half(k, z) - end, r = R[k]! - z, mid = angle(k, n); let out: (readonly [number, number])[] = [[-h, h]];
  for (const f of free) { if (f.from < mid - 25 || f.to > mid + 25) continue; const a = -Math.tan((f.from - mid) * RAD) * r, b = -Math.tan((f.to - mid) * RAD) * r; out = out.flatMap(([p, q]) => ([[p, Math.min(q, a)], [Math.max(p, b), q]] as const).filter(([s, t]) => t - s > .3)); }
  return out;
}
/** the water in its channel, half as wide as this; and where the pond on the open place lies: m before its wall, and how large */
export const RILL = 0.75, POND = { out: 3, r: 2.6 } as const;
export const wet = (k: number): { from: number; to: number } => { const a = Math.atan2(RILL + .25, R[k + 1]!) / RAD; return { from: WATER + a, to: WATER - a }; };

/** The flower garden between the lawn's south end and the top terrace: u along the lawn's end (more is farther east), v from it to the south */
export const LINK = { u0: -11.6, u1: 6.1, v1: 9.3, /** the lawn's west half ends so much sooner */ short: -.8, step: -6.2, /** where one comes in from the lawn */ door: [1.9, 4.5] } as const;
export const link: Deck = (() => { const t = LAWN.turn * RAD, x = -17.75; return { x: LAWN.x + x * Math.cos(t), z: LAWN.z - x * Math.sin(t), turn: LAWN.turn - 90, hx: 0, hz: 0, y: FLOOR[0] }; })();
/** the slice of the top terrace it runs into */ export const NECK = 4;

/** Rooms cut into the walls: under which terrace, in which slice, and what is made or sold there */
export type Trade = 'tea' | 'cakes' | 'herbs' | 'fruit' | 'tailor' | 'hardware' | 'noodles' | 'dry' | 'taste';
export interface Room { k: number; n: number; trade: Trade; sign: 'tea' | 'cakes' | 'herbal' | 'store' | 'hardware' | 'wonton' | 'day-teahouse' }
export const ROOMS: readonly Room[] = [
  { k: 0, n: 3, trade: 'taste', sign: 'tea' }, { k: 0, n: 5, trade: 'cakes', sign: 'cakes' }, { k: 0, n: 12, trade: 'herbs', sign: 'herbal' }, { k: 1, n: 6, trade: 'dry', sign: 'tea' }, { k: 1, n: 8, trade: 'fruit', sign: 'store' },
  { k: 2, n: 1, trade: 'noodles', sign: 'wonton' }, { k: 2, n: 3, trade: 'hardware', sign: 'hardware' }, { k: 3, n: 4, trade: 'tea', sign: 'day-teahouse' },
];
export const ROOM = { wide: 1.72, deep: 3.6, high: 2.75, counter: 2.1 } as const;
export const roomAt = (k: number, n: number): Room | undefined => ROOMS.find((q) => q.k === k && q.n === n);
/** a room's frame: its middle in the wall's face, on the floor before it; z out of the door */
export const door = (q: Room): Deck => at(angle(q.k, q.n), R[q.k + 1]!, FLOOR[q.k + 1]!);

/** The copper pot, as large as a house, and the basin it pours into */
export const POT: Deck = at(WATER, 30.6, FLOOR[0]);
/** The drying tower at the top terrace's north end: its foot, and its two floors above it */
const tower = (up: number, h: number): Deck => ({ ...at(4.4, 30.1, FLOOR[0] + up), hx: h, hz: h }); export const TOWER = tower(0, 1.75), LOFT = tower(6, 1.75), NEST = tower(11.4, 1.4);

/** rows of tea bushes: terrace, z of each row (from its back wall), how thick, how high */
export const ROWS = [3.45, 4.42] as const, BUSH = { half: .34, high: .72 } as const;
export interface Bush { d: Deck; x0: number; x1: number; z: number }
export const bushes = (): Bush[] => RINGS.flatMap((k) => slices(k).flatMap((n) => ROWS.flatMap((z, i) => {
  const free = [...heads.filter((h) => h.k === k).map((h) => (i ? h : { from: h.from + 1, to: h.to - 1 })), wet(k)]; if (k === 0 && Math.abs(n - 0) < 1) return []; return pieces(k, n, z, free, .55).filter(([a, b]) => b - a > .9).map(([x0, x1]) => ({ d: deck(k, n), x0, x1, z }));
})));

/** walls, knee high, at each terrace's edge, open where a stair comes up and where the water goes over */
export const curbs = (): Bush[] => RINGS.flatMap((k) => slices(k).flatMap((n) => pieces(k, n, 5.12, [...heads.filter((h) => h.k === k), wet(k)]).map(([x0, x1]) => ({ d: deck(k, n), x0, x1, z: 5.12 }))));
/** Balustrades over the drop: a to b. Round the top terrace's back, both ends of all four, the open place's free side, the flower garden */
export function rims(): (readonly [V3, V3])[] {
  const out: (readonly [V3, V3])[] = [], h = half(0, .15);
  for (const n of slices(0)) if (n !== NECK) out.push([on(deck(0, n), -h, .15), on(deck(0, n), h, .15)]);
  for (const k of RINGS) { const a = deck(k, 0), b = deck(k, MANY[k]! - 1), e = (z: number): number => half(k, z) - .14; out.push([on(a, -e(.15), .15), on(a, -e(DEEP), DEEP)], [on(b, e(DEEP), DEEP), on(b, e(.15), .15)]); }
  for (let n = 0; n < SIDES; n++) { const d = side(n); if (n * 360 / SIDES < FROM - TO && n !== 0) continue; const w = SKY && n === RIM_GAP.side ? RIM_GAP.half : 0; if (w) out.push([on(d, -d.hx, .15), on(d, -w, .15)], [on(d, w, .15), on(d, d.hx, .15)]); else out.push([on(d, -d.hx, .15), on(d, d.hx, .15)]); }
  const { u0, u1, v1, short } = LINK; out.push([on(link, u0 + .15, short), on(link, u0 + .15, 6)], [on(link, u1 - .15, v1 - .15), on(link, u1 - .15, .2)], [on(link, -7.7, v1 - .15), on(link, u1 - .15, v1 - .15)]);
  return out;
}
/** the stairs' own rails, on their open side and round the landing's end */
export const stairRails = (): (readonly [V3, V3])[] => FLIGHTS.flatMap((f): (readonly [V3, V3])[] => { const d = flight(f), z = OUT[1], a = -f.up * RUN, b = f.up * RUN, c = f.up * (RUN + LANDING); return [[on(d, a, z), on(d, b, z, DROP)], [on(d, b, z, DROP), on(d, c, z, DROP)], [on(d, c, z, DROP), on(d, c, .9, DROP)]]; });
/** pillars under the hill, on the old square 9 m and more below: where, and up to which floor */
export const PILLARS: readonly (readonly [t: number, r: number, k: number])[] = [[-62, 20, 2], [-82, 20, 2], [-104, 20, 2], [-46, 25, 1], [-82, 25, 1], [-108, 25, 1], [-50, 30.4, 0], [-68, 30.6, 0], [-88, 30.8, 0], [-114, 30.6, 0]];
export const FOOT = 395;

/** what stands there and can be walked round: kind of thing, frame, x, z, its half width, height and half depth */
export const TABLES: readonly (readonly [x: number, z: number])[] = [[-6, -5.6], [-7.4, 1.4], [-3.4, 5.6], [2.2, 7.4], [-2.6, -7.2]];
export const PINES: readonly { at: V3; high: number; lean: number }[] = [
  { at: on(link, -3.2, 5.9), high: 5.2, lean: 200 }, { at: on(link, 4.4, 7.4), high: 4.2, lean: 120 }, { at: on(deck(0, 9), 0, 1.1), high: 4.4, lean: 160 }, { at: on(deck(0, 13), .6, 1.2), high: 5, lean: 210 }, { at: on(deck(1, 10), 1, 1.1), high: 3.6, lean: 150 }, { at: on(deck(3, 5), .4, 1.2), high: 3.2, lean: 170 }, { at: [MID.x + 1.8, FLOOR[4], MID.z + 1], high: 6, lean: 190 },
];
/** the round bed in the middle of the open place, with its pine */ export const BED = { x: MID.x + 1.8, z: MID.z + 1, r: 1.7, high: .5 } as const;
export const stood = (): Solid[] => [
  ...PINES.slice(0, 6).map((p) => block(p.at, 0, .22, p.high * .6, .22)), block([BED.x, FLOOR[4], BED.z], 0, BED.r * .92, BED.high, BED.r * .92), block([BED.x, FLOOR[4], BED.z], 45, BED.r * .92, BED.high, BED.r * .92), block([BED.x, FLOOR[4], BED.z], 0, .25, 3.6, .25),
  ...TABLES.map(([x, z]) => block([MID.x + x, FLOOR[4], MID.z + z], 0, .5, .75, .5)), ...PILLARS.map(([t, r, k]) => { const d = at(t, r, FOOT); return block([d.x, FOOT, d.z], t, .5, FLOOR[k]! - THICK - FOOT, .5); }),
];
