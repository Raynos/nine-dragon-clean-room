// The opening in the middle of Dragon Gate Square: the look down into the city. Homes on its four sides down to 232 m, two galleries along them,
// red columns, boards of light and lanterns. Under it lies the middle of the Night Market (D14), whose floor at 226 m is not drawn here: iron stairs go down to it.
// The city has the ring of beams (247.2 to 249 m, 1.5 m into the opening) and the four columns, both solid; the homes and galleries are solid here.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { turned } from '../../look/things/make';
import { bar } from '../../zone/city/railing';
import { hangNet } from './market-net';
import { garden } from './garden';
import { TIES } from './garlands';
import { FLOOR, WELL } from './plan';

const [X0, X1, Z0, Z1] = WELL, MX = (X0 + X1) / 2, MZ = (Z0 + Z1) / 2;
/** the homes' lowest edge, the beams' lower and upper side, how deep the homes are and how far beams and galleries come in */
export const HOMES = 232.2, BEAM = [247.2, 249] as const, DEEP = 1.6, IN = 1.5;
/** Iron stairs all the way: from the market's floor along the east side and the south side to the lower gallery, on to the upper one, and from there to the deck. Each from its low to its high end, on its middle line */
export const STAIRS = [{ from: [-6.75, 237.1, 120.4], to: [-6.75, 242.1, 110] }, { from: [-5, 242.1, 106.25], to: [7.9, FLOOR, 106.25] },
  { from: [8.8, 226, 109.2], to: [8.8, 231.55, 120.7] }, { from: [6.6, 231.55, 121.45], to: [-4.9, 237.1, 121.45] }] as const;
const BROAD = 1.3;
/** the floors at their ends: x0, x1, y, z0, z1 */
const LANDINGS = [[-7.5, -6.1, 242.1, 105.5, 110.05], [-6.1, -4.95, 242.1, 105.5, 106.9], [7.85, 9.3, FLOOR, 104, 106.9], [6.55, 9.45, 231.55, 120.7, 122.15], [-7.5, -4.85, 237.1, 120.4, 122.5]] as const;
/** rails along the open edges of the corner between the two stairs: x0, z0 to x1, z1, on the upper gallery's floor; and on the top landing */
const EDGES = [[-6.1, 106.9, -6.1, 109.95, 242.1], [-6.1, 106.9, -4.95, 106.9, 242.1], [9.3, 105.9, 9.3, 106.9, FLOOR],
  [6.6, 122.1, 9.4, 122.1, 231.55], [9.4, 120.75, 9.4, 122.1, 231.55], [-6.05, 120.45, -4.9, 120.45, 237.1], [-7.5, 122.45, -4.9, 122.45, 237.1]] as const;
/** Out of the ditch: whoever leaps over the deck's rail lands on the beams a metre lower, and had to leap back. Two iron steps lead from there up to the top landing, where its rail ends: x0, x1, top; and from where to where they are broad (z) */
export const STEPS = { treads: [[9.28, 9.76, 249.67], [9.76, 10.24, 249.34]], z: [104.5, 105.8] } as const;
/** where the galleries' rails and the deck's leave a way through: on the west side by z, on the north side by x */
export const GAPS = { west: [105.5, 110.05], low: [120.4, 122.5], north: [-7.5, -4.95], deck: [7.85, 9.3] } as const;
/** the galleries' floors: under each two storeys of homes less */ export const GALLERIES = [242.1, 237.1] as const;
const STAIN: Paint = { scan: 'concrete-stained', tint: [.95, .8, .64], wet: .7, grime: .8 }, DARK: Paint = { scan: 'concrete-dark', tint: [.8, .74, .7], wet: .7, grime: .85 }, RED: Paint = { scan: 'plaster-pink', tint: [1.05, .18, .11], wet: .9, grime: .5 }, GOLD: Paint = { scan: 'plaster-pink', tint: [1.5, .95, .3], wet: .8, grime: .3 }, IRON: Paint = { scan: 'metal-green', tint: [.35, .5, .45], wet: .8, grime: .6 };
const WARM = [1, .62, .3] as const, TREAD: Paint = { scan: 'metal-sheet', tint: [.62, .5, .42], wet: .7, grime: .7 };
/** its sides as somebody sees them who hangs in the middle: the turn, the middle of the wall, how long it is, left and right end */
const SIDES = [
  { turn: 90, at: [X0, MZ], long: Z1 - Z0, left: [X0, Z1], right: [X0, Z0] }, { turn: 270, at: [X1, MZ], long: Z1 - Z0, left: [X1, Z0], right: [X1, Z1] },
  { turn: 0, at: [MX, Z0], long: X1 - X0, left: [X0, Z0], right: [X1, Z0] }, { turn: 180, at: [MX, Z1], long: X1 - X0, left: [X1, Z1], right: [X0, Z1] },
] as const;
/** the columns: four in the middles, the city's own, and four in the corners before the ends of its walls */
export const COLUMNS: readonly (readonly [number, number, number, number])[] = [[X0, MZ, .64, 226], [X1, MZ, .64, 226], [MX, Z0, .64, 226], [MX, Z1, .64, 226], [X0 - .05, Z0 - .05, .7, 230.6], [X1 + .05, Z0 - .05, .7, 230.6], [X0 - .05, Z1 + .05, .7, 230.6], [X1 + .05, Z1 + .05, .7, 230.6]];
const SIGNS = [['restaurant', 'tea'], ['pharmacy', 'store'], ['electric', 'herbal'], ['tea', 'wanhinglung']] as const;

export function opening(b: Block): void {
  const s = b.walls; b.distant = true;
  for (const [x, z, r, low] of COLUMNS) { s.box([x - r, low, z - r], [x + r, FLOOR - .02, z + r], RED, { skip: 'yY', bevel: .05 }); for (const y of [235.4, 246.6]) s.box([x - r - .05, y, z - r - .05], [x + r + .05, y + .3, z + r + .05], GOLD, { bevel: .03 });
    // (those in the corners end over the market's heads in a carved bud, as the posts of a temple gate do)
    if (low > 230) { s.box([x - r - .06, low, z - r - .06], [x + r + .06, low + .32, z + r + .06], GOLD, { bevel: .03 }); turned(s, [x, low - 1.35, z], [[.06, 0], [.3, .1], [.5, .42], [.46, .7], [.3, .86], [.62, 1.1], [.62, 1.35]], GOLD, 16, { paints: [GOLD, RED, RED, GOLD, GOLD, RED] }); } }
  SIDES.forEach(({ turn, at, long, left, right }, i) => {
    // the homes between the floors of the galleries
    let from = HOMES; for (const [k, top] of [...[...GALLERIES].reverse(), BEAM[0]].entries()) { facade(b, { left, right, from, top: top - .2, seed: 901 + i * 31 + k * 7, reach: k ? .55 : .95 }); from = top; }
    s.at([at[0], 0, at[1]], turn, () => {
      const h = long / 2;
      // the beams along the edge, a strip of gold tile under them, and the side the halls see
      s.box([-h, BEAM[0] - .02, 0], [h, BEAM[1] + .02, IN + .02], STAIN, { skip: 'z', bevel: .05 }); s.box([-h, BEAM[0] + .55, IN + .02], [h, BEAM[0] + .75, IN + .06], GOLD, { skip: 'z' }); s.box([-h, FLOOR - 1.02, -.02], [h, FLOOR, .3], STAIN, { bevel: .03 });
      s.quad([h, HOMES, -DEEP], [-h, HOMES, -DEEP], [-h, FLOOR - .6, -DEEP], [h, FLOOR - .6, -DEEP], DARK); s.quad([-h, HOMES, -DEEP], [h, HOMES, -DEEP], [h, HOMES, 0], [-h, HOMES, 0], DARK);
      // the galleries: a floor, a rail, a lamp on the wall every five metres
      for (const y of GALLERIES) {
        s.box([-h, y - .2, 0], [h, y, IN], STAIN, { skip: 'z', bevel: .03 }); s.box([-h, y - .32, IN - .16], [h, y - .2, IN], IRON);
        // (`x` runs to the right of whoever looks at the wall: on the west side that is towards smaller z)
        const gap = y !== GALLERIES[0] ? (i === 0 ? [MZ - GAPS.low[1], MZ - GAPS.low[0]] : null) : i === 0 ? [MZ - GAPS.west[1], MZ - GAPS.west[0]] : i === 2 ? [GAPS.north[0] - MX, GAPS.north[1] - MX] : null;
        for (const [a, c] of gap ? [[-h, gap[0]!], [gap[1]!, h]] : [[-h, h]]) { const n = Math.max(1, Math.round((c! - a!) / 1.25)); for (let k = 0; k <= n; k++) { const x = a! + (c! - a!) * k / n; s.box([x - .02, y, IN - .1], [x + .02, y + 1.05, IN - .06], IRON, { skip: 'yY' }); } for (const up of [.35, .7, 1.05]) s.box([a!, y + up - .02, IN - .1], [c!, y + up + .02, IN - .06], IRON); }
      }
      for (const [y, power] of [[GALLERIES[0] - .5, 34], [GALLERIES[1] - .5, 40], [BEAM[0] - .4, 30]] as const) for (const x of [-h * .55, h * .5]) { s.tube([[x, y, .7], [x, y + .3, .7]], .012, IRON, 4); s.tube([[x, y - .2, .7], [x, y, .7]], .1, { scan: 'plain', tint: [1, .72, .4], glow: .85 }, 8, true); s.lamp({ at: [x, y - .3, .8], colour: WARM, power, reach: 9, kind: 'lamp' }); }
    });
    // boards of light on the beams and over the lower gallery, washing between
    const put = (x: number, y: number, z: number): V3 => { const a = turn * Math.PI / 180; return [at[0] + x * Math.cos(a) + z * Math.sin(a), y, at[1] + z * Math.cos(a) - x * Math.sin(a)]; };
    SIGNS[i]!.forEach((sign, k) => b.draw('board', put((k ? .52 : -.5) * long / 2, BEAM[0] + .82, IN + .06), turn, { seed: 40 + i * 2 + k, wide: 4.4, high: .8, sign, open: true }));
    b.draw('sign', put((i % 2 ? .3 : -.28) * long, GALLERIES[1] + 1.9, .1), turn, { seed: 60 + i, sign: SIGNS[(i + 1) % 4]![0], high: 2 });
    b.draw('washing', put((i % 2 ? -.3 : .3) * long, GALLERIES[0] + 2.3, .1), turn, { seed: 70 + i, wide: 3 });
    if (i < 3) b.leaves.at(put((i - 1) * 3.4, BEAM[1] + .1, IN), turn, () => garden(b.leaves, 81 + i * 3, i === 0));
  });
  stairs(b);
  hangNet(s);
  // Each wire bears on an eye below a slab or a beam. The diagonal
  // stay and the plate run back under the edge, clear of the steps.
  for (const [i, ties] of TIES.entries()) for (const { x, y, z } of ties) {
    const top = i ? GALLERIES[0] - .2 : BEAM[0];
    const dx = i === 2 ? 0 : .42 * Math.sign(x - MX), dz = i === 2 ? .42 * Math.sign(z - MZ) : 0;
    s.tube([[x, top, z], [x, y, z], [x + dx, top, z + dz]], .021, IRON, 6);
    s.tube([[x, y - .044, z], [x, y + .051, z]], .047, GOLD, 7, true);
    s.tube([[x, top - .072, z], [x, top, z]], .082, IRON, 6, true);
  }
  // The washing and three strings of lamps move in across.ts and garlands.ts.
  b.distant = false;
}
/** the two stairs with their landings: open iron treads between two side beams, a rail towards the middle */
function stairs(b: Block): void {
  const s = b.walls, w = BROAD / 2;
  for (const { from, to } of STAIRS) { const dx = to[0] - from[0], dz = to[2] - from[2], long = Math.hypot(dx, dz), up = to[1] - from[1], turn = Math.atan2(dx, dz) * 180 / Math.PI, n = Math.round(up / .19);
    s.at([from[0], from[1], from[2]], turn, () => {
      for (let i = 1; i <= n; i++) { const z = long * (i - .5) / n, y = up * i / n; s.box([-w, y - .035, z - long / n * .55], [w, y, z + long / n * .55], TREAD); }
      for (const e of [-1, 1]) { s.tube([[e * w, -.1, 0], [e * w, up - .1, long]], .07, IRON, 5); s.tube([[e * w, 1.05, 0], [e * w, up + 1.05, long]], .025, IRON, 5); s.tube([[e * w, .55, 0], [e * w, up + .55, long]], .016, IRON, 4); for (let k = 0; k <= 7; k++) s.tube([[e * w, up * k / 7 - .1, long * k / 7], [e * w, up * k / 7 + 1.05, long * k / 7]], .02, IRON, 4); }
    }); }
  for (const [x0, z0, x1, z1, y] of EDGES) { for (const up of [.55, 1.05]) s.tube([[x0, y + up, z0], [x1, y + up, z1]], up > 1 ? .025 : .016, IRON, 5); const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.2)); for (let k = 0; k <= n; k++) s.tube([[x0 + (x1 - x0) * k / n, y, z0 + (z1 - z0) * k / n], [x0 + (x1 - x0) * k / n, y + 1.05, z0 + (z1 - z0) * k / n]], .02, IRON, 4); }
  for (const [x, z] of [[6.75, 120.9], [9.25, 120.9], [6.75, 121.95], [9.25, 121.95]] as const) s.tube([[x, 226, z], [x, 231.4, z]], .06, IRON, 6);
  /* (as the stairs: open treads between two side beams) */ for (const [x0, x1, y] of STEPS.treads) { s.box([x0, y - .035, STEPS.z[0]], [x1, y, STEPS.z[1]], TREAD); for (const z of STEPS.z) s.box([x0, BEAM[1], z - .03], [x0 + .06, y - .035, z + .03], IRON); } for (const z of STEPS.z) s.tube([[STEPS.treads[0][0], FLOOR - .1, z], [STEPS.treads[1][1] + .1, BEAM[1] + .06, z]], .05, IRON, 5);
  for (const [x0, x1, y, z0, z1] of LANDINGS) { s.box([x0, y - .06, z0], [x1, y, z1], TREAD); s.box([x0, y - .18, z0], [x1, y - .06, z0 + .1], IRON); s.box([x0, y - .18, z1 - .1], [x1, y - .06, z1], IRON); }
}
/** solid: the homes on the four sides, the galleries and their rails */
export function openingStops(): Solid[] {
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: 'wall' | 'floor'): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
  const ring = (out: number, inn: number, y0: number, y1: number, tone: 'wall' | 'floor'): Solid[] => [box(X0 - out, X0 + inn, y0, y1, Z0 - out, Z1 + out, tone), box(X1 - inn, X1 + out, y0, y1, Z0 - out, Z1 + out, tone), box(X0 + inn, X1 - inn, y0, y1, Z0 - out, Z0 + inn, tone), box(X0 + inn, X1 - inn, y0, y1, Z1 - inn, Z1 + out, tone)];
  const rail = (y: number): Solid[] => { const a = IN - .14, c = IN; return [box(X0 + a, X0 + c, y, y + 1.05, Z0 + a, Z1 - a, 'wall'), box(X1 - c, X1 - a, y, y + 1.05, Z0 + a, Z1 - a, 'wall'), box(X0 + c, X1 - c, y, y + 1.05, Z0 + a, Z0 + c, 'wall'), box(X0 + c, X1 - c, y, y + 1.05, Z1 - c, Z1 - a, 'wall')]; };
  // (the upper gallery's rail leaves the ways to the stairs free)
  const upper = GALLERIES[0], a = IN - .14, west = (z0: number, z1: number): Solid => box(X0 + a, X0 + IN, upper, upper + 1.05, z0, z1, 'wall'), north = (x0: number, x1: number): Solid => box(x0, x1, upper, upper + 1.05, Z0 + a, Z0 + IN, 'wall'), whole = rail(upper);
  return [...ring(DEEP, 0, HOMES, BEAM[0], 'wall'), ...GALLERIES.flatMap((y) => ring(0, IN, y - .2, y, 'floor')), ...rail(GALLERIES[1]).slice(1), ...[[Z0 + a, GAPS.low[0]], [GAPS.low[1], Z1 - a]].map(([z0, z1]) => box(X0 + a, X0 + IN, GALLERIES[1], GALLERIES[1] + 1.05, z0!, z1!, 'wall')),
    west(GAPS.west[1], Z1 - a), whole[1]!, north(GAPS.north[1], X1 - IN), whole[3]!, ...EDGES.map(([x0, z0, x1, z1, y]) => box(x0 - .04, x1 + .04, y, y + 1.05, z0 - .04, z1 + .04, 'wall')),
    ...LANDINGS.map(([x0, x1, y, z0, z1]) => box(x0, x1, y - .12, y, z0, z1, 'floor')), ...STEPS.treads.map(([x0, x1, y]) => box(x0, x1, BEAM[1], y, ...STEPS.z, 'floor')), ...STAIRS.map(ramp), ...STAIRS.flatMap(sides)];
}
/** the railings on both sides of a stair, where they are drawn. (They were only drawn: from the upper one he fell 11 m to the market's floor) */
function sides({ from: [ax, ay, az], to: [bx, by, bz] }: (typeof STAIRS)[number]): Solid[] {
  const long = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / long * BROAD / 2, nz = (bx - ax) / long * BROAD / 2; return [-1, 1].map((e) => bar([ax + nx * e, ay, az + nz * e], [bx + nx * e, by, bz + nz * e]));
}
/** a stair is a smooth slope to his feet, its upper side through the edges of the treads */
function ramp({ from, to }: (typeof STAIRS)[number]): Solid {
  const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]] as const, flat = Math.hypot(d[0], d[2]), long = Math.hypot(...d), yaw = Math.atan2(d[0], d[2]), pitch = -Math.atan2(d[1], flat), cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2), thick = .1, down = thick / Math.cos(pitch);
  return { tone: 'floor', x: (from[0] + to[0]) / 2, y: (from[1] + to[1]) / 2 - down, z: (from[2] + to[2]) / 2, hx: BROAD / 2, hy: thick, hz: long / 2, rot: { x: cy * sp, y: sy * cp, z: -sy * sp, w: cy * cp } };
}
