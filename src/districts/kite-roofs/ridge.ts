// The kite ridge, the Kite Roofs' second piece: seven houses under one long roof north of the engine house, a walk three metres wide on top and tiles that
// fall away on both sides. Measured on the city's own houses, whose bodies stay; the city's stepped roofs on them are taken away (`ROOFTOPS`) for smooth ones.
// The walk is kept free from end to end: mission 16 fights here.
import type { Solid } from '../../core/place';
import type { Soft } from '../../move/catches';
import { CABLE } from '../steel-door/where';

/** the boards on top; the tiles' lower edge */ export const WALK = 423.15, EAVES = 419.55;
/** One of the seven houses: the middle of its roof, how long that is along the ridge, and how it is turned, in degrees as the city has it (90: along z) */
export interface Roof { x: number; z: number; long: number; yaw: number }
const roof = (x: number, z: number, long: number, yaw: number): Roof => ({ x, z, long, yaw });
export const ROOFS: readonly Roof[] = [roof(179.81, -182.84, 8.05, 88.59), roof(180.04, -190.59, 7.75, 87.94), roof(180.36, -198.39, 7.54, 87.31), roof(180.83, -204.54, 5.4, 85.84), roof(181.94, -209.94, 6.47, 84), roof(183.66, -215.3, 6.13, 82.21), roof(186.01, -220.84, 5.12, 80.59)];
/** half as wide as the walk, and as the roof at its eaves */ export const TOP = 1.5, REACH = 5.75;
/** what the city has built on these seven houses, and round the masts on them */
export const ROOFTOPS = { min: { x: 172, y: 419.04, z: -226 }, max: { x: 193.5, y: 428.5, z: -178.6 } } as const;
/** how steep the tiles are, and how long from the boards to the eaves */
export const STEEP = Math.atan2(WALK - EAVES, REACH - TOP), DOWN = Math.hypot(WALK - EAVES, REACH - TOP);
const RAD = Math.PI / 180;
/** a place on a roof: so far along it to the north, and so far across to the east */
export function over(r: Roof, along: number, across: number): { x: number; z: number } { const a = r.yaw * RAD; return { x: r.x + Math.cos(a) * along + Math.sin(a) * across, z: r.z - Math.sin(a) * along + Math.cos(a) * across }; }
/** the ridge's middle at that z */
export function ridge(z: number): number { const i = Math.max(1, ROOFS.findIndex((r) => r.z <= z)), n = z < ROOFS.at(-1)!.z ? ROOFS.length - 1 : i, a = ROOFS[n - 1]!, b = ROOFS[n]!; return a.x + (b.x - a.x) * (a.z - z) / (a.z - b.z); }
const joint = (i: number): number => (ROOFS[i]!.z - ROOFS[i]!.long / 2 + ROOFS[i + 1]!.z + ROOFS[i + 1]!.long / 2) / 2;
/** the six kite posts, one where two roofs meet, on the valley's side of the walk */
export const POSTS = ROOFS.slice(1).map((_, i) => { const z = joint(i); return { x: ridge(z) - 1.25, z, top: WALK + 3.5 }; });
/** The last one in the north has a little board on top, where kites are let off: whoever stands on it comes down on what is under it (hooks.ts has its iron) */
export const PERCH = { x: POSTS.at(-1)!.x, y: POSTS.at(-1)!.top + .1, z: POSTS.at(-1)!.z, half: .42 } as const;
/** two chimneys, beside the walk on the side of the yard */
export const CHIMNEYS = [[1, .6], [4, .4]].map(([i, along]) => ({ ...over(ROOFS[i!]!, along!, 2.9), yaw: ROOFS[i!]!.yaw, half: .5, top: 425.3 }));

/** Nets under the eaves on both sides and round the north gable, at the height of the engine house's, whose they carry on: whoever slips on the tiles lies in one.
 *  A square one to a house; where the next stands further east, a corner of rim closes the step */
export const NETTED = 418; const OUT = 8.9, NORTH_END = -223.5, FAR = NORTH_END - 3.2;
export interface Net { x0: number; x1: number; z0: number; z1: number }
const spans = ROOFS.map((r, i) => ({ x: r.x, z1: i ? joint(i - 1) : -178.75, z0: i < ROOFS.length - 1 ? joint(i) : NORTH_END })), last = spans.at(-1)!;
export const RIDGE_NETS: readonly Net[] = [...spans.flatMap(({ x, z0, z1 }) => [{ x0: x - OUT, x1: x - 4.9, z0, z1 }, { x0: x + 4.9, x1: x + OUT, z0, z1 }]), { x0: last.x - OUT, x1: last.x + OUT, z0: FAR, z1: NORTH_END }];
/** its outer rim, from the engine house's west corner round the north end to the east corner */
export const RIM: readonly (readonly [x: number, z: number])[] = (() => { const w = (x: number): number => x - OUT + .1, e = (x: number): number => x + OUT - .1; return [...spans.flatMap(({ x, z0, z1 }, i): [number, number][] => [[w(x), z1], [w(x), i === spans.length - 1 ? FAR + .1 : z0]]), ...[...spans].reverse().flatMap(({ x, z0, z1 }, i): [number, number][] => [[e(x), i ? z0 : FAR + .1], [e(x), z1]])]; })();

/** (run round this way, the drop is on the far side of each piece: -1) */
export const ridgeRims = (): Solid[] => [...railings(), ...ropes(), ...rims(GUARD, FOOTBRIDGE.to.y), ...RIM.slice(1).flatMap(([x, z], i) => { const [a, c] = RIM[i]!, long = Math.hypot(x - a, z - c); if (long < .02) return []; const t = Math.atan2(c - z, x - a) / 2; return [{ tone: 'wall' as const, x: (x + a) / 2, y: NETTED + 6.5, z: (z + c) / 2, hx: long / 2 + .05, hy: 6.6, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, edge: -1 as const }]; })];
export const ridgeSofts = (): Soft[] => RIDGE_NETS.map((n, i) => ({ tone: 'wall', x: (n.x0 + n.x1) / 2, y: NETTED - .06, z: (n.z0 + n.z1) / 2, hx: (n.x1 - n.x0) / 2, hy: .06, hz: (n.z1 - n.z0) / 2, id: `kite-ridge-${i}`, kind: 'net' }));
/** what one walks on and bumps into: to each house the boards, a slab of tiles on either side, and the room under them */
/** Boards with cleats out of the nets up on to the tiles, for under the eaves he can't leap: where they begin in the net, and end on the tiles */
export const GANGWAYS = ([[0, -1.5, 1], [3, 0, 1], [5, .5, 1], [2, 0, -1], [5, -.5, -1], [6, 1.6, 1]] as const).map(([i, along, side]) => { const r = ROOFS[i]!; return { foot: { ...over(r, along, side * 8.1), y: NETTED - .02 }, head: { ...over(r, along, side * (REACH - .5)), y: EAVES + .45 }, wide: 1.1 }; });
/** From the walk's south end down on to the wind engine's slab, in under the ring of struts between its legs: whoever ran over the end took hold of that ring in his fall and hung there */
export const RAMP = { foot: { x: 181.9, y: 420.82, z: -174.7 }, head: { x: 180.6, y: WALK - .01, z: -179 }, wide: 1.4 };
/** From the footbridge's top up on to that slab, square to its side and in the line to the ramp: 1.1 m, and whoever followed the arrow ran at its edge and slid along it until he hung off the corner */
export const STEP = { foot: { x: 185.04, y: 419.72, z: -170.01 }, head: { x: 183.11, y: 420.88, z: -171.16 }, wide: 2.4 };
/** a board from one place to another, as a solid */
const board = ({ foot, head, wide }: (typeof GANGWAYS)[number]): Solid => { const dx = head.x - foot.x, dy = head.y - foot.y, dz = head.z - foot.z, flat = Math.hypot(dx, dz), a = Math.atan2(-dz, dx) / 2, b = Math.atan2(dy, flat) / 2; return { tone: 'floor', x: (foot.x + head.x) / 2, y: (foot.y + head.y) / 2 - .04, z: (foot.z + head.z) / 2, hx: Math.hypot(flat, dy) / 2, hy: .04, hz: wide / 2, rot: { x: Math.sin(a) * Math.sin(b), y: Math.sin(a) * Math.cos(b), z: Math.cos(a) * Math.sin(b), w: Math.cos(a) * Math.cos(b) } }; };
/** The footbridge, from the engine house south-east over the roofs to the high one before the gardens, clear of every wind and hoop: where its middle line runs, piece by piece, and how wide it is */
export const FOOTBRIDGE = { from: { x: 184.75, y: 419.74, z: -169.5 }, to: { x: 198.1, y: 410.03, z: -148.4 }, wide: 1.5, pieces: 6, sag: .5 } as const;
export const SPAN: readonly { x: number; y: number; z: number }[] = Array.from({ length: FOOTBRIDGE.pieces + 1 }, (_, i) => { const { from: a, to: b, pieces, sag } = FOOTBRIDGE, t = i / pieces; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), z: a.z + (b.z - a.z) * t }; });
/** its railings hold him on foot, on either side: unseen, and there is a rope to see */
const railings = (): Solid[] => SPAN.slice(1).flatMap((b, i) => { const a = SPAN[i]!, dx = b.x - a.x, dz = b.z - a.z, long = Math.hypot(dx, dz), t = Math.atan2(-dz, dx) / 2; return ([1, -1] as const).map((side): Solid => ({ tone: 'wall', x: (a.x + b.x) / 2 - dz / long * side * (FOOTBRIDGE.wide / 2 - .04), y: (a.y + b.y) / 2 + 1.2, z: (a.z + b.z) / 2 + dx / long * side * (FOOTBRIDGE.wide / 2 - .04), hx: long / 2 + .02, hy: 2.2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, edge: side })); });
/** ... and as high as they are drawn, 1.1 m, they are solid: what is unseen holds nobody who goes about the free city, and a dash went out between the ropes and down into the alley. A leap still takes him over */
export const ropes = (): Solid[] => [...SPAN.slice(1).flatMap((b, i) => { const a = SPAN[i]!, l = Math.hypot(b.x - a.x, b.z - a.z); return ([1, -1] as const).flatMap((side) => held(i, side).map(([from, to]): Solid => { const x = -(b.z - a.z) / l * side * (FOOTBRIDGE.wide / 2 - .04), z = (b.x - a.x) / l * side * (FOOTBRIDGE.wide / 2 - .04), at = (t: number) => ({ x: a.x + (b.x - a.x) * t + x, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t + z }), q = board({ foot: at(to), head: at(from), wide: .08 }); return { ...q, tone: 'wall', y: q.y + .54, hy: .55 }; })); }), ...rims(GUARD, FOOTBRIDGE.to.y).map(({ edge: _, ...q }): Solid => ({ ...q, y: FOOTBRIDGE.to.y + .55, hy: .55 }))];
/** Where its first piece lies in the net round the engine house (solid.ts) both ropes are open, from so far along it to so far (0 to 1): whoever went past its mouth stood in that net, half a step from the boards, with a rope before him that is solid (mission 16, 24 December 2026) */
export const OPENING = { 1: [.45, .86], [-1]: [.6, 1] } as const;
/** which parts of the i-th piece have a rope on that side (1: the west) */
export const held = (i: number, side: 1 | -1): readonly (readonly [from: number, to: number])[] => { const [a, b] = OPENING[side]; return i ? [[0, 1]] : b < 1 ? [[0, a], [b, 1]] : [[0, a]]; };
/** A rope on the roof at its foot, along the edges on either side of it: a dash in its mouth, half aside, went past the end of its own rope and off the roof */
export const GUARD: readonly (readonly (readonly [x: number, z: number])[])[] = [[[196.3, -141.7], [196.3, -149.4], [196.63, -149.4]], [[198.31, -149.4], [204.7, -149.4]]];
/** (run round this way, the drop is on the far side of each piece: -1) */
const rims = (lines: typeof GUARD, y: number): Solid[] => lines.flatMap((line) => line.slice(1).map(([x, z], i): Solid => { const [a, c] = line[i]!, t = Math.atan2(c - z, x - a) / 2; return { tone: 'wall', x: (x + a) / 2, y: y + 1.2, z: (z + c) / 2, hx: Math.hypot(x - a, z - c) / 2 + .05, hy: 2.2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, edge: -1 }; }));
/** The thick cable leaves here for the ledge with the steel door across the valley, over the heads of whoever walks: held in a clamp on an arm of a mast, which stands on the walk's yard side */
export const CLAMP = CABLE.from, STAY = { x: ridge(CLAMP.z) + 1.28, z: CLAMP.z, top: CLAMP.y + 1.15, foot: { x: ridge(CLAMP.z) + 5.2, y: EAVES + .5, z: CLAMP.z - .4 } } as const;
export const ridgeSolids = (): Solid[] => [
  ...[...GANGWAYS, RAMP, STEP].map(board), ...SPAN.slice(1).map((b, i) => board({ foot: b, head: SPAN[i]!, wide: FOOTBRIDGE.wide })),
  ...ROOFS.flatMap((r): Solid[] => {
    const t = r.yaw * RAD / 2, turn = { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, hx = r.long / 2 + .12, thick = .15, mid = (WALK + EAVES) / 2;
    const slab = (side: 1 | -1): Solid => { const a = STEEP * side / 2, across = side * ((TOP + REACH) / 2 - Math.sin(STEEP) * thick), at = over(r, 0, across); return { tone: 'floor', x: at.x, y: mid - Math.cos(STEEP) * thick, z: at.z, hx, hy: thick, hz: DOWN / 2, rot: { x: Math.cos(t) * Math.sin(a), y: Math.sin(t) * Math.cos(a), z: -Math.sin(t) * Math.sin(a), w: Math.cos(t) * Math.cos(a) } }; };
    return [{ tone: 'floor', x: r.x, y: WALK - .2, z: r.z, hx, hy: .2, hz: TOP, rot: turn }, slab(1), slab(-1), { tone: 'wall', x: r.x, y: 420.3, z: r.z, hx: r.long / 2, hy: 1.2, hz: 3.4, rot: turn }];
  }),
  ...POSTS.map((p): Solid => ({ tone: 'wall', x: p.x, y: (WALK + p.top) / 2, z: p.z, hx: .1, hy: (p.top - WALK) / 2, hz: .1 })),
  { tone: 'floor', x: PERCH.x, y: PERCH.y - .04, z: PERCH.z, hx: PERCH.half, hy: .04, hz: PERCH.half },
  { tone: 'wall', x: STAY.x, y: (WALK + STAY.top) / 2, z: STAY.z, hx: .13, hy: (STAY.top - WALK) / 2, hz: .13 },
  ...CHIMNEYS.map((c): Solid => ({ tone: 'wall', x: c.x, y: (c.top + 420.5) / 2, z: c.z, hx: c.half, hy: (c.top - 420.5) / 2, hz: c.half, rot: { x: 0, y: Math.sin(c.yaw * RAD / 2), z: 0, w: Math.cos(c.yaw * RAD / 2) } })),
];
