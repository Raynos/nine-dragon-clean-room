// Plain ground for the drains (row K14): a start room, two forks, a pit, and a shaft forty metres deep. Data only: the page
// draws it and the tests walk it. Not the city's own drains; those come with the district.
//
//   z ^                  wrong (north)
//     |                      |
//        the pit (wrong) -- hub ----- right ----- head [shaft] ---- the iron door
//                            |
//        wrong ---- start ---+ right
//                     |
//                    kerb: a grating in its wall, where he learns what the flame does before he has to choose
//
// At a fork the tunnels go off to the sides, never straight on: a flame that is blown at the lens looks upright.
import type { Anchor, Vec } from '../core/hook';
import type { Solid, Tone } from '../core/place';
import type { HoldFace, Water } from '../move/catches';
import type { Built } from '../page/ground';
import type { AirPlan } from './air';
import type { Hung } from './rag';

/** the tunnels' floor, the shaft's, and the rock's foot and top */
export const TOP = 100, BOTTOM = 60;
const FOOT = 54, ROOF = 114;
interface Room { x0: number; x1: number; z0: number; z1: number; floor: number; ceil: number }
const room = (x0: number, x1: number, z0: number, z1: number, floor = TOP, ceil = TOP + 3.2): Room => ({ x0, x1, z0, z1, floor, ceil });
const STEPS = 11, RISE = 0.25, TREAD = 0.55, PIT = TOP - STEPS * RISE, EDGE = -10;
/** the rungs go down the shaft's west wall, in one string */
export const SHAFT = { x0: 40, x1: 52, z0: 45, z1: 56 }, RUNGS = { x: SHAFT.x0, z: 50.5, half: 0.45 };
/** the rungs down the shaft, as his hands know them */
export const LADDER: HoldFace = { id: 'rungs', x: RUNGS.x, z: RUNGS.z, nx: 1, nz: 0, half: RUNGS.half, y0: BOTTOM + 0.6, y1: TOP };
export const DOOR: Vec = { x: 61, y: BOTTOM, z: 50.5 };
export const ROOMS = {
  start: room(-5, 5, 0, 10, TOP, TOP + 4), kerb: room(-3, 3, -14, 0, TOP, TOP + 3.4),
  wrong1: room(-33, -5, 5.5, 8.5), right1: room(5, 11, 5.5, 8.5), bend: room(8, 11, 8.5, 46),
  hub: room(2, 14, 46, 56, TOP, TOP + 5),
  north: room(6.5, 9.5, 56, 88),
  landing: room(EDGE, 2, 49.5, 52.5),
  pit: room(-32, EDGE - STEPS * TREAD, 47.5, 54.5, PIT),
  right2: room(14, 34, 49.5, 52.5),
  head: room(34, SHAFT.x0, 46, 55, TOP, TOP + 4),
  shaft: room(SHAFT.x0, SHAFT.x1, SHAFT.z0, SHAFT.z1, BOTTOM, TOP + 12),
  way: room(SHAFT.x1, DOOR.x, 48, 53, BOTTOM),
} as const;
/** The grating: good air blows out of it. Where he stands to hold the lamp to it */
export const GRATE = { x: ROOMS.kerb.x0, y: TOP + 1.25, z: -6, half: 0.6, high: 0.5, stand: { x: ROOMS.kerb.x0 + 0.95, y: TOP, z: -6.1 } };
/** the middle of the first fork, where he feels the draught in his face */
export const FORK = { x: 0, z: 3.6 };
/** under the rungs, so that a slip from high up ends in water */
export const SUMP: Water = { id: 'sump', x0: SHAFT.x0, x1: SHAFT.x0 + 5.5, z0: 48.6, z1: 52.4, top: BOTTOM - 0.25, floor: BOTTOM - 3.6 };

/** Four rings, one over each ledge. The ledges stand on both sides of the rungs by turns */
export interface Ring { id: string; at: Vec; /** where he stands to tie */ stand: Vec }
const LEDGES = [91, 82, 73, 64].map((y, i) => ({ y, z0: i % 2 ? 51.3 : 46, z1: i % 2 ? 55 : 49.7 }));
export const RINGS: readonly Ring[] = LEDGES.map(({ y, z0, z1 }, i) => ({ id: `ring ${i + 1}`, at: { x: SHAFT.x0 + 0.12, y: y + 1.35, z: (z0 + z1) / 2 }, stand: { x: SHAFT.x0 + 0.9, y, z: (z0 + z1) / 2 } }));

const pocket = (r: Room, along: 'x' | 'z', a: number, b: number) => ({ min: { x: r.x0, y: r.floor - 1, z: r.z0 }, max: { x: r.x1, y: r.ceil, z: r.z1 }, along, a, b });
export const DRAIN_AIR: AirPlan = {
  pockets: [
    pocket(ROOMS.wrong1, 'x', -7, -30),
    pocket(ROOMS.north, 'z', 58, 82),
    // a little of it has crept up to the way in: the flame is small before he is at the steps
    { ...pocket(ROOMS.landing, 'x', 1, -7), worst: 0.4 },
    // it lies in the pit like water in a bath: yellow at the top of the steps, blue half way down, none left on the floor
    { min: { x: ROOMS.pit.x0, y: PIT - 1, z: 47 }, max: { x: EDGE, y: TOP + 3.2, z: 55 }, along: 'y', a: TOP + 1.5, b: PIT + 1.2 },
  ],
  vents: [{ at: { x: GRATE.x, y: GRATE.y, z: GRATE.z }, x: 1, z: 0, reach: 1.9 }],
  still: [{ ...pocket(ROOMS.wrong1, 'x', -5, -5.6) }, { ...pocket(ROOMS.north, 'z', 56, 56.6) }, { min: { x: ROOMS.pit.x0, y: PIT - 1, z: 47 }, max: { x: ROOMS.landing.x1, y: TOP + 3.2, z: 55 }, along: 'x', a: 2, b: 1.4 }],
  // up out of the shaft, along the right tunnels, and out through the start's roof
  draught: [{ x: 46, y: BOTTOM, z: 50.5 }, { x: 45, y: TOP + 1, z: 50.8 }, { x: 7, y: TOP + 1, z: 51 }, { x: 9.4, y: TOP + 1, z: 44 }, { x: 9.5, y: TOP + 1, z: 7.2 }, { x: 5, y: TOP + 1, z: 6.9 }, { x: 0, y: TOP + 1, z: 4.4 }, { x: -2.5, y: TOP + 1, z: 3.6 }],
  // water falls through a grating here, on the way along the right tunnel's middle: he can go round it
  drips: [{ min: { x: 20, y: TOP, z: 50.6 }, max: { x: 21.4, y: TOP + 3.2, z: 52.5 } }],
};

/** Torn cloth at both sides of every mouth he has to choose from, and one on the grating's bars. All alike: the air makes the difference */
export const RAGS: readonly Hung[] = [
  ...[-5.7, 5.7].flatMap((x) => [5.95, 8.05].map((z): Hung => ({ at: { x, y: TOP + 3.1, z }, across: 'z', long: 1.35, wide: 0.42 }))),
  ...[1.3, 14.7].flatMap((x) => [49.95, 52.05].map((z): Hung => ({ at: { x, y: TOP + 3.1, z }, across: 'z', long: 1.35, wide: 0.42 }))),
  ...[6.95, 9.05].map((x): Hung => ({ at: { x, y: TOP + 3.1, z: 56.7 }, across: 'x', long: 1.35, wide: 0.42 })),
  ...[[0.42, 0.52], [-0.3, 0.3]].map(([up, z]): Hung => ({ at: { x: GRATE.x + 0.09, y: GRATE.y + up, z: GRATE.z + z }, across: 'y', long: 0.85, wide: 0.24 })),
];

/** Rock with the rooms cut out of it: every piece goes from the foot up to a floor, or from a ceiling to the top. */
function cut(rooms: readonly Room[], out: Room): Solid[] {
  const lines = (of: (r: Room) => number[]) => [...new Set([out, ...rooms].flatMap(of))].sort((a, b) => a - b), xs = lines((r) => [r.x0, r.x1]), zs = lines((r) => [r.z0, r.z1]), solids: Solid[] = [];
  const put = (tone: Tone, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => solids.push({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
  for (let k = 1; k < zs.length; k++) for (let i = 1, from = 0; i < xs.length; i++) {
    const at = (n: number) => rooms.find((r) => xs[n] >= r.x0 && xs[n + 1] <= r.x1 && zs[k - 1] >= r.z0 && zs[k] <= r.z1), here = at(i - 1);
    if (i < xs.length - 1 && at(i) === here) continue;
    if (here) { put('floor', xs[from], xs[i], FOOT, here.floor, zs[k - 1], zs[k]); put('wall', xs[from], xs[i], here.ceil, ROOF, zs[k - 1], zs[k]); } else put('wall', xs[from], xs[i], FOOT, ROOF, zs[k - 1], zs[k]);
    from = i;
  }
  return solids;
}

/** what is left of a piece of rock that lies no further than `rind` from a room: the rest nobody ever sees, and in the city something else may stand there */
function near(b: Solid, rooms: readonly Room[], rind: number): Solid[] {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const r of rooms) {
    const a = [Math.max(b.x - b.hx, r.x0 - rind), Math.max(b.y - b.hy, r.floor - rind), Math.max(b.z - b.hz, r.z0 - rind)], c = [Math.min(b.x + b.hx, r.x1 + rind), Math.min(b.y + b.hy, r.ceil + rind), Math.min(b.z + b.hz, r.z1 + rind)];
    if (a.every((v, i) => v < c[i]! - 0.001)) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i]!, a[i]!); hi[i] = Math.max(hi[i]!, c[i]!); }
  }
  return lo[0]! < hi[0]! ? [{ ...b, x: (lo[0]! + hi[0]!) / 2, y: (lo[1]! + hi[1]!) / 2, z: (lo[2]! + hi[2]!) / 2, hx: (hi[0]! - lo[0]!) / 2, hy: (hi[1]! - lo[1]!) / 2, hz: (hi[2]! - lo[2]!) / 2 }] : [];
}

/** `rind`: only so much rock round the rooms (m); without it all of it, a block of 100 x 60 x 108 m */
export function buildDrains(rind?: number): Built {
  const steps = Array.from({ length: STEPS }, (_, i) => room(EDGE - (i + 1) * TREAD, EDGE - i * TREAD, 49.5, 52.5, TOP - (i + 1) * RISE));
  // (the first that holds a spot is it: the sump before the shaft)
  const sump: Room = { x0: SUMP.x0, x1: SUMP.x1, z0: SUMP.z0, z1: SUMP.z1, floor: SUMP.floor, ceil: ROOMS.shaft.ceil };
  const all = [sump, ...Object.values(ROOMS), ...steps], rock = cut(all, { x0: -36, x1: 64, z0: -17, z1: 91, floor: 0, ceil: 0 }), solids = rind === undefined ? rock : rock.flatMap((b) => near(b, all, rind));
  for (const { y, z0, z1 } of LEDGES) solids.push({ tone: 'floor', x: SHAFT.x0 + 1.4, y: y - 0.2, z: (z0 + z1) / 2, hx: 1.4, hy: 0.2, hz: (z1 - z0) / 2 });
  const anchors: Anchor[] = RINGS.map((r, i) => ({ id: `drain-${i}`, x: r.at.x + 0.5, y: r.stand.y + 4, z: r.at.z, land: { ...r.stand, x: r.stand.x + 0.2 } }) as Anchor);
  const holds: HoldFace[] = [LADDER];
  const at = (id: string, name: string, x: number, y: number, z: number, facing: number) => ({ id, name, at: { x, y: y + 0.05, z }, facing });
  return {
    geo: { solids, anchors, updrafts: [], labels: [], spawn: { x: 0, y: TOP + 0.05, z: -11.5 } },
    land: { height: () => FOOT + 0.5, x0: -48, z0: -30, x1: 80, z1: 112 },
    catches: { holds, waters: [SUMP] },
    stations: [at('start', 'With the lamp', 0, TOP, -11.5, 0), at('first', 'The first fork', 0, TOP, 2, 0), at('fork', 'The second fork', 9.5, TOP, 46.5, 0), at('pit', 'Over the pit', 1.2, TOP, 51, -Math.PI / 2), at('shaft', 'The top of the shaft', 37, TOP, 50.5, Math.PI / 2), at('foot', 'The foot of the shaft', 48.2, BOTTOM, 55.2, -Math.PI / 2)],
  };
}
