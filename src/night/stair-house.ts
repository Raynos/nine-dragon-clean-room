// The stair from the market's halls up to Dragon Gate Square, 24 m in eight flights, for the city: it lies on the city's own steps and landings
// (docs/research/v2-for-real/big/tools/city/startstair.py), which bear him and are not drawn. Open to the gorge in the north, homes in the south, the kitchens' street behind the wall in the east (floor.ts). In the hall's metres.
import type { Solid } from '../core/place';
import { bar } from '../zone/city/railing';
import { dice } from '../look/stand/street';
import type { Lamp, Paint, Shape, V3 } from '../look/parts/shape';
import type { Block } from '../look/kit/block';

// The last rise ends on the landing. The city's seventeen real treads
// extend from x=13.6 to x=17.68, 3.5 metres west of these hall positions.
const FLIGHTS = 8, RISE = 3, RISERS = 18, TREADS = RISERS - 1, FOOT = 17.1, HEAD = 21.18, WEST = 14.62, EAST = 23.95, HALF = 3.24, SIDE = 1.575, WIDE = 2.8;
const STONE: Paint = { scan: 'paving-slabs', tint: [0.6, 0.57, 0.54], wet: 0.7, grime: 0.6 }, RAW: Paint = { scan: 'concrete-stained', tint: [0.95, 0.93, 0.9], wet: 0.5, grime: 0.8 }, TILE: Paint = { scan: 'tile-white', tint: [0.42, 0.66, 0.56], wet: 0.7, grime: 0.6 }, PALE: Paint = { scan: 'tile-worn', tint: [1.1, 1.06, 0.95], wet: 0.6, grime: 0.7 };
const RED: Paint = { scan: 'wood-planks', tint: [0.9, 0.08, 0.05], wet: 0.45, grime: 0.25 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.5, 0.12, 0.08], wet: 0.6, grime: 0.5 };
const EDGE: Paint = { scan: 'concrete-plain', tint: [1.8, 1.04, .14], wet: .28, grime: .54 };
const RIM: Paint = { scan: 'metal-flaking', tint: [1.54, 1.37, 1.11], wet: .44, metal: .6, grime: .28 };
const WARM: Lamp['colour'] = [1, 0.66, 0.34], ROSE: Lamp['colour'] = [1, 0.34, 0.2];

/** an iron railing from a to b, its posts upright */
function railing(s: Shape, a: readonly [number, number, number], b: readonly [number, number, number]): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(long / 0.9)), at = (k: number, up: number): [number, number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + up, a[2] + (b[2] - a[2]) * k];
  for (const up of [1.04, 0.55]) s.tube([at(0, up), at(1, up)], up > 1 ? 0.032 : 0.018, IRON, 7); for (let i = 0; i <= n; i++) s.tube([at(i / n, 0), at(i / n, 1.04)], 0.02, IRON, 5);
}
/** Every railing of the stair, from its low or western end to the other: both sides of each flight, the open sides of each landing, and round the hole for the flights down. Drawn and solid from this one
 *  list: they were only drawn, and whoever ran straight on over the top landing fell 20 m into the market */
export function railings(down = false): (readonly [V3, V3])[] {
  const out: (readonly [V3, V3])[] = [], w = WIDE / 2;
  for (let k = 0; k < FLIGHTS; k++) {
    const east = k % 2 === 0, y0 = k * RISE, y1 = y0 + RISE, z = east ? -SIDE : SIDE; for (const q of [z - w, z + w]) out.push(east ? [[FOOT, y0, q], [HEAD, y1, q]] : [[HEAD, y0, q], [FOOT, y1, q]]);
    if (k === FLIGHTS - 1) break; const [x0, x1] = east ? [HEAD, EAST] : [WEST, FOOT]; for (const q of [-HALF + 0.05, HALF - 0.05]) out.push([[x0, y1, q], [x1, y1, q]]); if (east) out.push([[EAST - 0.05, y1, -HALF], [EAST - 0.05, y1, HALF]]);
  }
  if (down) { const [x0, z0, x1, z1] = HOLE; for (const z of [z0, z1]) out.push([[x0, 0, z], [x1, 0, z]]); out.push([[x1, 0, z0], [x1, 0, z1]]); }
  return out;
}
export const railingSolids = (down = false): Solid[] => railings(down).map(([a, b]) => bar(a, b));
/** two posts and a lintel with two lanterns, at its foot, so high that the lens goes under them. (The one at its head is the square's, with all that stands on the deck) */
function gate(s: Shape): void {
  for (const z of [-1.95, 1.95]) s.box([WEST + 0.05, 0, z - 0.14], [WEST + 0.33, 4.24, z + 0.14], RED, { bevel: 0.03 });
  s.box([WEST + 0.02, 4.1, -2.5], [WEST + 0.36, 4.4, 2.5], RED, { bevel: 0.03 }); s.box([WEST - 0.06, 4.44, -2.7], [WEST + 0.46, 4.58, 2.7], { scan: 'plain', tint: [0.05, 0.16, 0.12], wet: 0.8 }, { bevel: 0.03 });
  for (const z of [-1.25, 1.25]) { s.tube([[WEST + 0.2, 4.1, z], [WEST + 0.2, 4, z]], 0.008, IRON, 4); s.box([WEST + 0.06, 3.6, z - 0.14], [WEST + 0.34, 4, z + 0.14], { scan: 'plain', tint: [1, 0.2, 0.07], glow: 0.8 }, { bevel: 0.09 }); s.lamp({ at: [WEST + 0.6, 3.4, z], colour: ROSE, power: 24, reach: 6, kind: 'lamp' }); }
}

/** The well round it: homes in the south and the east, the river side open. The city's own columns, beams and slabs stand in it and are clad here */
const WELL = { south: 5.12, /** where the wall to the kitchens' street stands: homes beyond it would stand in that street, and people walked through them */ east: 24.5, north: -6.2, wall: 14.64, high: 23 } as const, COLUMN = 24.5;
/** the lens stays in the well: middle x, z, half x, height, half z */
export const WELL_WALLS = [[19.6, 5.3, 5, 24, 0.1], [24.5, -0.5, 0.1, 24, 5.8]] as const;

/** the hole in this floor for the flights to the district below: x, z, x, z */
export const HOLE = [17.1, 0.1, 21.5, 3.1] as const;

// Twelve triangles, the old strip's box budget. Across the stair the
// two walking lines have scoured the paint thinner and polished it.
// The narrow bare bevel takes a glint as the player moves past it.
function nosing(s: Shape, at: V3, east: boolean, seed: number): void {
  const r = dice(seed), w = WIDE / 2 - .04, u = r() * 3, v = r() * 2;
  s.at(at, east ? -90 : 90, () => {
    s.quad([-w, -.022, .004], [w, -.022, .004], [w, 0, .004], [-w, 0, .004], EDGE, { u0: u, v0: v });
    s.quad([-w, 0, .004], [w, 0, .004], [w, .004, 0], [-w, .004, 0], RIM, { u0: u, v0: v });
    const xs = [-w, -.5 - .24 * r(), r() * .16 - .08, .5 + .24 * r(), w];
    let a = 0, b = 0;
    for (const [i, x] of xs.entries()) {
      const wear = i % 2 ? .47 + .53 * r() : .15 * r();
      const paint: Paint = { scan: 'concrete-plain', tint: [1.94 - wear, 1.23 - .58 * wear, .13 + .21 * wear], wet: .24 + .39 * wear, grime: .55 - .42 * wear, metal: .2 * wear };
      const depth = .042 - .018 * wear;
      const c = s.point([x, .004, 0], [0, 1, 0], u + x, v, paint);
      const d = s.point([x, .004, -depth], [0, 1, 0], u + x, v + depth, paint);
      if (i) { s.tri(a, c, d); s.tri(a, d, b); }
      a = c; b = d;
    }
  });
}
/** `down`: those flights are there. Else the floor goes over them */
export function stairHouse(b: Block, down = false): void {
  const s = b.walls; well(b, down); for (const [a, c] of railings(down)) railing(s, a, c);
  const r = dice(77), run = (HEAD - FOOT) / TREADS, w = WIDE / 2, up = RISE / RISERS;
  s.box([WEST, -0.12, -HALF], [down ? HOLE[0] : FOOT + 1.6, 0.02, HALF], STONE, { bevel: 0.01 });
  for (let k = 0; k < FLIGHTS; k++) {
    const east = k % 2 === 0, y0 = k * RISE, y1 = y0 + RISE, z = east ? -SIDE : SIDE;
    for (let i = 0; i < TREADS; i++) {
      const x = east ? FOOT + run * i : HEAD - run * (i + 1), y = y0 + up * (i + 1); s.box([x, y - up - 0.16, z - w], [x + run, y, z + w], STONE);
      nosing(s, [east ? x : x + run, y, z], east, 107 + k * 577 + i * 37);
    }
    if (k === FLIGHTS - 1) break; // (its last landing is the square's deck)
    const [x0, x1] = east ? [HEAD, EAST] : [WEST, FOOT]; s.box([x0, y1 - 0.4, -HALF], [x1, y1 - 0.02, HALF], RAW, { bevel: 0.02 }); s.box([x0, y1 - 0.02, -HALF], [x1, y1 + 0.01, HALF], STONE);
    // under every landing a lamp for the flight below it
    const lx = (x0 + x1) / 2; { s.tube([[lx, y1 - 0.4, 0], [lx, y1 - 0.62, 0]], 0.01, IRON, 4); s.box([lx - 0.16, y1 - 0.74, -0.16], [lx + 0.16, y1 - 0.62, 0.16], { scan: 'plain', tint: [0.03, 0.1, 0.07], wet: 0.8 }, { bevel: 0.04 }); s.box([lx - 0.06, y1 - 0.8, -0.06], [lx + 0.06, y1 - 0.74, 0.06], { scan: 'plain', tint: [1, 0.74, 0.42], glow: 0.9 }); s.lamp({ at: [lx, y1 - 0.95, 0], colour: WARM, power: 40, reach: 9, kind: 'lamp' }); }
  }
  // the hall's wall beside it, storey by storey: tiles to the shoulder, then plaster gone dark, and bills where people wait for breath. Its doorway stays free
  const top = FLIGHTS * RISE; s.at([WEST, 0, 0], 90, () => {
    for (let k = 0; k < FLIGHTS / 2; k++) {
      const y0 = k * RISE * 2, y1 = y0 + RISE * 2, parts: [number, number][] = k ? [[-WELL.south, -WELL.north]] : [[-WELL.south, -1.7], [1.7, -WELL.north]]; if (!k) s.box([-1.7, 4.6, 0], [1.7, y1, 0.03], PALE);
      for (const [a, c] of parts) { s.box([a, y0, 0], [c, y0 + 1.5, 0.05], TILE, { bevel: 0.004 }); s.box([a, y0 + 1.5, 0], [c, y1, 0.03], PALE); }
      if (k) for (let i = 0; i < 9; i++) s.bill(Math.floor(r() * 12), [(r() - 0.5) * 4.6, y0 + 1.75 + r() * 0.8, 0.036 + i * 0.0015], 0.34 + r() * 0.24);
    }
    // to every landing a lamp in a cage, on the pipe that feeds it
    for (let k = 1; k < FLIGHTS / 2; k++) {
      const y = k * RISE * 2 + 2.75; s.tube([[2.75, y + 0.1, 0.1], [0.1, y + 0.1, 0.07]], 0.016, IRON, 5); s.box([-0.13, y - 0.13, 0.03], [0.13, y + 0.16, 0.1], { scan: 'plain', tint: [0.03, 0.1, 0.07], wet: 0.8 }, { bevel: 0.02 });
      s.box([-0.07, y - 0.09, 0.1], [0.07, y + 0.1, 0.2], { scan: 'plain', tint: [1, 0.74, 0.42], glow: 0.9 }, { bevel: 0.04 }); for (const q of [-0.05, 0.04]) s.box([-0.1, y + q, 0.1], [0.1, y + q + 0.012, 0.225], IRON); for (const x of [-0.1, 0, 0.1]) s.tube([[x, y - 0.12, 0.11], [x, y - 0.1, 0.22], [x, y + 0.11, 0.22], [x, y + 0.13, 0.11]], 0.007, IRON, 4);
      s.lamp({ at: [0, y, 0.5], colour: WARM, power: 26, reach: 6, kind: 'lamp' });
    }
    for (const x of [-2.9, 2.75, 2.95]) s.tube([[x, 0, 0.1], [x, top - 0.5, 0.1]], 0.045, { scan: 'metal-flaking', tint: [0.8, 0.74, 0.7], wet: 0.6, grime: 0.8 }, 7);
  });
  gate(s);
}

const FRAME: Paint = { scan: 'plain', tint: [0.09, 0.16, 0.13], wet: 0.6 }, LEDGE: Paint = { scan: 'concrete-stained', tint: [0.6, 0.57, 0.53], wet: 0.6, grime: 0.9 };
/** a wall of homes, `long` wide, from its middle and foot (`near`: he walks past it; else it is seen over the light well, and has balconies): two rows of windows to each 6 m, tiles to the shoulder, washing, pipes and coolers. Every third window is dark */
export function homes(b: Block, at: V3, turn: number, long: number, seed: number, high: number = WELL.high, near = true): void {
  const s = b.walls, r = dice(seed), n = Math.floor(long / 2.7), step = long / n, rows = Math.floor((high - 1.4) / 3);
  s.at(at, turn, () => {
    s.box([-long / 2, 0, -0.12], [long / 2, high, 0], PALE);
    for (let k = 0; k * 6 < high; k++) { const y = k * 6; s.box([-long / 2, y, 0], [long / 2, y + 1.35, 0.03], TILE, { bevel: 0.004 }); s.box([-long / 2, y + 2.9, 0], [long / 2, y + 3.12, 0.14], LEDGE, { bevel: 0.02 }); if (k) s.box([-long / 2, y - 0.14, 0], [long / 2, y + 0.06, 0.2], LEDGE, { bevel: 0.02 }); }
    for (let row = 0; row < rows; row++) for (let i = 0; i < n; i++) {
      const u = -long / 2 + step * (i + 0.5) + (r() - 0.5) * 0.4, y = row * 3 + 1.5 + (row % 2 ? 0.15 : 0), wide = 0.95 + r() * 0.45, tall = 1.15, lit = r() < 0.66, a = u - wide / 2, c = u + wide / 2, bill = r();
      if (near && row === 0 && bill < 0.5) { for (let q = 0; q < 4; q++) s.bill(Math.floor(r() * 12), [u + (r() - 0.5) * 1.1, 1.75 + r() * 0.6, 0.006 + q * 0.002], 0.36 + r() * 0.24); continue; }
      s.pane({ at: [a, y, 0.02], wide, tall, room: Math.floor(r() * 8), lit: lit ? 1 : 0, colour: r() < 0.25 ? [0.7, 1.2, 1.1] : [1.5, 0.98, 0.55] });
      for (const [q, t] of [[[a - 0.06, y - 0.06], [c + 0.06, y]], [[a - 0.06, y + tall], [c + 0.06, y + tall + 0.06]], [[a - 0.06, y], [a, y + tall]], [[c, y], [c + 0.06, y + tall]], [[u - 0.02, y], [u + 0.02, y + tall]]] as const) s.box([q[0], q[1], 0], [t[0], t[1], 0.07], FRAME);
      s.box([a - 0.12, y - 0.12, 0], [c + 0.12, y - 0.06, 0.18], FRAME);
    }
  });
  const rad = (turn * Math.PI) / 180, on = (u: number, y: number): V3 => [at[0] + Math.cos(rad) * u, at[1] + y, at[2] - Math.sin(rad) * u];
  for (let row = near ? 1 : 0; row < rows; row++) for (let i = 0; i < n; i++) { const u = -long / 2 + step * (i + 0.5), what = r(), q = Math.floor(r() * 900) + 1; if (what < 0.3) b.draw('washing', on(u, row * 3 + 1.2), turn, { seed: q, wide: 2 }); else if (what < 0.5) b.draw('cooler', on(u, row * 3 + 0.45), turn, { seed: q }); else if (!near && what < 0.62) b.draw('balcony', on(u, row * 3 + 0.3), turn, { seed: q, wide: 2.2 }); else if (what < 0.7) b.draw('climber', on(u, row * 3 + 1.3), turn, { seed: q, wide: 1.4, high: 1.6 }); }
  for (let i = 0; i <= n; i++) if (i % 2 === 0) b.draw('pipes', on(Math.max(-long / 2 + 0.3, Math.min(long / 2 - 0.3, -long / 2 + step * i)), 0), turn, { seed: seed + i, high: high - 0.4 });
}
function well(b: Block, down: boolean): void {
  const s = b.walls, { south, east, north, wall, high } = WELL;
  homes(b, [(wall + east) / 2, 0, south], 180, east - wall, 311);
  // the floor, also over the flights that go on down behind the shutter; and the square's deck from below, round the hole he comes up through
  const hole = HOLE, floor = (x0: number, z0: number, x1: number, z1: number): void => s.box([x0, -0.1, z0], [x1, 0.012, z1], STONE);
  if (!down) floor(wall, north, east, south); else { floor(wall, north, hole[0], south); floor(hole[2], north, east, south); floor(hole[0], north, hole[2], hole[1]); floor(hole[0], hole[3], hole[2], south); }
  for (const [lo, hi] of [[[wall, north], [east, -3.3]], [[wall, 3.3], [east, south]], [[23, -3.3], [east, 3.3]]] as const) s.box([lo[0], high - 0.1, lo[1]], [hi[0], high, hi[1]], RAW);
  s.box([14.5, high, -3.3], [17.1, high + 0.97, 3.3], RAW); for (const z of [-3.3, 3.27]) s.box([17.1, high - 0.1, z], [23, high + 0.97, z + 0.03], RAW); s.box([22.97, high - 0.1, -3.3], [23, high + 0.97, 3.3], RAW);
  // (the end of the hall's own wall, 1.2 m thick)
  s.box([13.9, 0, north - 0.04], [14.66, high, north + 0.02], PALE);
  // the two columns, and the beams that the eastern landings lie on
  for (const [z0, z1] of [[-5.66, -4.34], [4.22, south]] as const) { s.box([COLUMN - 0.78, 0, z0], [COLUMN + 0.78, high, z1], RAW, { bevel: 0.03 }); s.box([COLUMN - 0.82, 0, z0 - 0.04], [COLUMN + 0.82, 1.5, Math.min(south, z1 + 0.04)], TILE, { bevel: 0.01 }); }
  for (let k = 0; k < 4; k++) s.box([EAST - 0.03, 2 + k * 6, -4.4], [COLUMN + 0.6, 3.015 + k * 6, 4.3], RAW, { bevel: 0.02 });
  // cloth on lines over the open side, and two strings of lanterns up the well
  b.draw('line', [COLUMN + 0.7, 16.9, -5.2], 0, { seed: 63, to: [2.7, 0.1, 9.4] }); for (let k = 0; k < 3; k++) { b.draw('lanterns', [WEST + 0.6, 5.3 + k * 6, -4.6], 0, { seed: 71 + k, to: [9, -0.3, 0], open: true }); }
}
