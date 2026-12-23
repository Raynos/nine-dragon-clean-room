// The foot of the New Tower: the bridge over the gorge, the west gate, and the tower's face over them. All of it is new and all of it is alike:
// pale stone, bronze, jade steel, warm light behind frosted glass. No neon, no washing, no dirt: nobody lives here, and that is what one should feel.
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { AFAR, ALL, BRIDGE, FLOORS, GATE, HALF, LANDING, OUT, PLATE, RAILS, SILL, STOREY, TOWER, WIDE, Y, face, floorsOf } from './plan';

const STONE: Paint = { scan: 'paving-granite', tint: [1.05, 1.02, .96], wet: .8, grime: .2 }, STRIP: Paint = { scan: 'paving-slabs', tint: [.62, .64, .62], wet: .9, grime: .25 };
const PALE: Paint = { scan: 'concrete-plain', tint: [1.5, 1.5, 1.46], wet: .3, grime: .06 }, FOOT: Paint = { scan: 'paving-granite', tint: [.74, .72, .68], wet: .5, grime: .3 }, TILE: Paint = { scan: 'tile-white', tint: [1.1, 1.06, .96], wet: .3, grime: .1 };
const BRONZE: Paint = { scan: 'plain', tint: [.27, .19, .11], metal: .85, wet: .45, grime: .3 }, JADE: Paint = { scan: 'plain', tint: [.03, .066, .056], wet: .35, grime: .3 };
const GLOBE: Paint = { scan: 'plain', tint: [1, .68, .38], glow: .26 }, SLIT: Paint = { scan: 'plain', tint: [1, .66, .34], glow: .16 }, DARK: Paint = { scan: 'plain', tint: [.1, .11, .12], wet: .9, grime: .1 };
const WARM = [1, .64, .32] as const, RAD = Math.PI / 180;
/** story floors 1 to 40 of 70 are lit, those above stand furnished and dark */
export const LIT = Math.round(FLOORS * 40 / 70);

/** a railing along +x from 0 to `long`, its face to +z: a kerb, posts, thin bars, a broad handrail */
function railing(s: Shape, long: number): void {
  const bays = Math.max(1, Math.round(long / 2.06)), w = long / bays; s.box([0, 0, -.16], [long, .2, .16], STONE, { skip: 'y', bevel: .02 });
  for (let i = 0; i <= bays; i++) s.box([i * w - .05, .2, -.05], [i * w + .05, 1.08, .05], JADE, { skip: 'yY' });
  s.box([0, .3, -.02], [long, .34, .02], JADE); s.box([-.05, 1.06, -.07], [long + .05, 1.13, .07], BRONZE, { bevel: .015 });
  for (let i = 0; i < bays; i++) for (let k = 1; k < 13; k++) { const x = (i + k / 13) * w; s.box([x - .011, .34, -.011], [x + .011, 1.06, .011], JADE, { skip: 'yY' }); }
}
/** a lamp on a slim post: a globe of frosted glass. They all stand alike, and all of them are lit */
function post(s: Shape, at: V3): void {
  s.at(at, 0, () => { s.tube([[0, 0, 0], [0, .5, 0]], .1, BRONZE, 10, true); s.tube([[0, .5, 0], [0, 3.1, 0]], .045, JADE, 8); s.tube([[0, 3.08, 0], [0, 3.16, 0]], .13, BRONZE, 10, true);
    const r = .2; for (const [a, b] of [[0, .4], [.4, .8], [.8, 1.2], [1.2, 1.57]] as const) for (const e of [-1, 1]) for (let i = 0; i < 10; i++) { const p = (h: number, k: number): V3 => { const t = k / 10 * Math.PI * 2; return [Math.cos(t) * Math.cos(h) * r, 3.36 + e * Math.sin(h) * r, Math.sin(t) * Math.cos(h) * r]; }; const q: [V3, V3, V3, V3] = [p(a, i + 1), p(a, i), p(b, i), p(b, i + 1)]; if (e > 0) s.quad(...q, GLOBE); else s.quad(q[1], q[0], q[3], q[2], GLOBE); }
    s.lamp({ at: [0, 3.36, 0], colour: WARM, power: 52, reach: 9, kind: 'lamp' }); });
}
/** metres along the bridge where its lamps stand, in pairs */
export const LAMPS = [3, 9.2, 15.4, 21.6] as const;

export function bridge(s: Shape, wet: Shape, shut: boolean, walk = false): void {
  const { x: [x0, x1], z: [z0, z1] } = BRIDGE, long = x1 - x0, y = Y + .025, mid = (z0 + z1) / 2;
  const flat = (a: number, b: number, c: number, d: number, by: Paint, up = 0): void => wet.quad([a, y + up, d], [b, y + up, d], [b, y + up, c], [a, y + up, c], by, { u0: a, v0: -d });
  flat(x0 - .1, x1 + 1.1, z0, mid - 1.6, STONE); flat(x0 - .1, x1 + 1.1, mid + 1.6, z1, STONE); flat(x0 - .1, x1 + 1.1, mid - 1.6, mid + 1.6, STRIP);
  for (const e of [-1, 1]) wet.box([x0 - .1, Y, mid + e * 1.6 - .05], [x1 + 1.1, Y + .035, mid + e * 1.6 + .05], BRONZE, { skip: 'y' });
  for (const { at, turn, long: l } of runs(walk)) s.at(at, turn, () => railing(s, l));
  // the plate over the hole between slab and bridge
  wet.box([PLATE.x[0], Y - .3, PLATE.z[0]], [PLATE.x[1], Y + .012, PLATE.z[1]], STONE);
  for (const a of LAMPS) for (const z of [z0 + .55, z1 - .55]) post(s, [x0 + a, Y, z]);
  // its sides over the drop: a deep pale band with a rib under every second post
  for (const [z, e] of [[z0, -1], [z1, 1]] as const) { const at = (a: number, b: number, lo: number, hi: number, out: number, by: Paint): void => s.box([a, Y + lo, Math.min(z, z + e * out)], [b, Y + hi, Math.max(z, z + e * out)], by, { skip: e > 0 ? 'z' : 'Z' }); at(x0, x1, -.95, .02, .14, PALE); at(x0, x1, -1.02, -.95, .18, BRONZE); at(x0, x1, -5, -4.6, .14, PALE); for (let i = 0; i <= 6; i++) at(x0 + long * i / 6 - .14, x0 + long * i / 6 + .14, -4.6, -.95, .12, PALE); }
  // the turned slab he comes from
  wet.at(LANDING.at, LANDING.turn, () => { const l = LANDING.long / 2, w = LANDING.wide / 2; for (const [c, d, by] of [[-w, -1.6, STONE], [1.6, w, STONE], [-1.6, 1.6, STRIP]] as const) wet.quad([-l, .015, d], [l, .015, d], [l, .015, c], [-l, .015, c], by, { u0: 0, v0: -d }); });
  // the board everybody passes on the way to the shut gate, on the railing where the evening sun falls on it
  if (shut) s.at(LANDING.at, LANDING.turn, () => { const z = -LANDING.wide / 2 + .26; s.box([-5.35, .26, z], [-1.95, 1.2, z + .06], BRONZE, { bevel: .012 }); s.board({ id: 'no-way', at: [-5.25, .33, z + .07], wide: 3.2, tall: .8, glow: 0 }); });
  // the seam to the square's strip, which ends at x 34: a step of granite across the slab's end
  s.at(LANDING.at, LANDING.turn, () => s.box([-LANDING.long / 2 - .02, -.02, -LANDING.wide / 2], [-LANDING.long / 2 + .34, .04, LANDING.wide / 2], FOOT, { skip: 'y', bevel: .012 }));
}
/** the railings, one straight run after the other. `walk`: the way out on to the ledge round the foot stands open */
const runs = (walk: boolean): { at: V3; turn: number; long: number }[] => RAILS.flatMap((line) => line.slice(1).flatMap((b, i) => { const a = line[i]!; if (walk && a[1] === OUT.z && b[1] === OUT.z) return []; const dx = b[0] - a[0], dz = b[1] - a[1]; return [{ at: [a[0], Y, a[1]] as V3, turn: Math.atan2(-dz, dx) / RAD, long: Math.hypot(dx, dz) }]; }));

/** one of the gate's four leaves, 3.2 m wide and 4.4 m high: jade steel with six frosted panes, folded back against the passage's wall */
function leaf(s: Shape): void { s.box([-1.6, .06, 0], [1.6, 4.46, .09], JADE, { bevel: .012 }); for (const x of [-.78, .78]) for (let k = 0; k < 3; k++) { const y0 = .5 + k * 1.3; s.box([x - .6, y0, .09], [x + .6, y0 + 1.12, .115], BRONZE, { skip: 'z' }); s.quad([x - .54, y0 + .06, .12], [x + .54, y0 + .06, .12], [x + .54, y0 + 1.06, .12], [x - .54, y0 + 1.06, .12], { scan: 'plain', tint: [.26, .27, .26], wet: .4, grime: .1 }); } }

/** Where the shut gate stands: four leaves across the passage, `x` their front, `z` the middle */
export const SHUT = { x: 76.45, z: 140, half: 6.5 } as const;
/** and in the east, where Mak's round room stands close behind them: the foot of the leaves, their front to +x */
export const EAST = { x: 164.17, z: 140 } as const;
/** The gate's four leaves. Shut, as it is from the first hour on: a line of light under them, and in their middle a lock one sees from the bridge.
 *  Open, from mission 18 on: folded back, two by two, against the passage's walls */
export function leaves(s: Shape, shut: boolean): void {
  if (!shut) { for (const [n, e] of [[17, 1], [15, -1], [1, 1], [31, -1]] as const) inPassage(s, n, e, () => { for (const k of [0, 1]) s.at([(e > 0 ? -1 : 1) * (8.4 - k * .25), 0, 2.2 + k * .16], 0, () => leaf(s)); }); return; }
  for (const [x, z, turn] of [[SHUT.x + .1, SHUT.z, -90], [EAST.x, EAST.z, 90]] as const) s.at([x, Y, z], turn, () => { for (const x of [-4.83, -1.61, 1.61, 4.83]) s.at([x, 0, 0], 0, () => leaf(s));
    s.box([-SHUT.half, 4.48, -.1], [SHUT.half, 5, .24], BRONZE, { skip: 'zY' }); s.quad([-SHUT.half, .035, .06], [SHUT.half, .035, .06], [SHUT.half, .06, .02], [-SHUT.half, .06, .02], SLIT);
    // the lock: a bronze plate as wide as a man is tall, two bolts through it, a keyhole
    s.tube([[0, 1.75, .1], [0, 1.75, .2]], .82, BRONZE, 28, true); s.tube([[0, 1.75, .2], [0, 1.75, .26]], .6, { ...JADE, tint: [.02, .045, .038] }, 28, true); for (const y of [1.45, 2.05]) { s.box([-1.5, y - .075, .24], [1.5, y + .075, .36], BRONZE, { bevel: .02 }); for (const e of [-1, 1]) s.box([e * 1.35 - .12, y - .16, .09], [e * 1.35 + .12, y + .16, .4], BRONZE, { bevel: .02 }); }
    s.tube([[0, 1.75, .26], [0, 1.75, .34]], .2, BRONZE, 18, true); s.box([-.03, 1.62, .34], [.03, 1.8, .345], DARK); s.lamp({ at: [0, 3.6, 1.5], colour: WARM, power: 60, reach: 7, kind: 'room' }); });
}
/** beside its two gates the tower's feet stand open to the street: a high window of frosted glass in each, all the way round, so that nobody gets in past a gate */
export const BAYS = ALL.filter((n) => n % HALF !== 0 && n % HALF !== HALF - 1);
export function bays(s: Shape): void {
  for (const n of BAYS) { const { at, turn } = face(n, -.45); s.at(at, turn, () => { const w = 2.7, pane = 2 * w / 3; s.box([-w, 0, -.1], [w, .7, .06], FOOT, { skip: 'zxXy' }); s.box([-w, 4.6, -.1], [w, 5, .06], BRONZE, { skip: 'zxXY' });
    for (let i = 0; i <= 3; i++) s.box([-w + i * pane - .05, .7, -.06], [-w + i * pane + .05, 4.6, .08], BRONZE, { skip: 'zyY' }); s.box([-w, 3.3, -.04], [w, 3.38, .07], BRONZE, { skip: 'zxX' }); s.quad([-w, .7, 0], [w, .7, 0], [w, 4.6, 0], [-w, 4.6, 0], { scan: 'plain', tint: [1, .6, .3], glow: .035 }); }); }
}
/** the passage from one of its walls: +z looks across it, x runs along it, 0 is 34.6 m from the tower's middle */
const inPassage = (s: Shape, n: 1 | 15 | 17 | 31, e: number, draw: () => void): void => { const a = n * 360 / TOWER.slices * RAD, r = 34.6; s.at([TOWER.x + Math.cos(a) * r, Y, TOWER.z + Math.sin(a) * r], 90 - a / RAD + e * 90, draw); };

export function gate(s: Shape, wet: Shape): void {
  // the ends of the walls the tower stands on, with a plinth; at the gate they are its jambs
  for (const i of ALL) { const k = i % HALF, jamb = k === 1 || k === HALF - 1, a = i * 360 / TOWER.slices * RAD, r = TOWER.outer - .02, half = jamb ? 2.16 : k ? 1.86 : 0; if (!half) continue;
    s.at([TOWER.x + Math.cos(a) * r, Y, TOWER.z + Math.sin(a) * r], 90 - a / RAD, () => { s.box([-half, 0, 0], [half, 5, .1], PALE, { skip: 'zyY' }); s.box([-half - .04, 0, 0], [half + .04, .6, .16], FOOT, { skip: 'zy', bevel: .02 }); if (jamb) { s.box([-.5, 1.5, .1], [.5, 3.6, .16], BRONZE, { skip: 'z' }); s.quad([-.42, 1.58, .165], [.42, 1.58, .165], [.42, 3.52, .165], [-.42, 3.52, .165], SLIT); s.lamp({ at: [0, 2.6, .9], colour: WARM, power: 60, reach: 9, kind: 'room' }); } });
  }
  // the passage's two walls: a tiled dado with a bronze line, a slit of light along it, and the leaves of the gate folded back
  for (const [n, e] of [[17, 1], [15, -1]] as const) inPassage(s, n, e, () => {
    s.box([-10.3, 0, 2.1], [10.3, 2.3, 2.15], TILE, { skip: 'zyxX' }); s.box([-10.3, 2.3, 2.1], [10.3, 4.99, 2.14], PALE, { skip: 'zYxX' }); s.box([-10.3, 2.28, 2.1], [10.3, 2.36, 2.19], BRONZE, { skip: 'z' }); s.box([-10.3, 0, 2.1], [10.3, .16, 2.2], FOOT, { skip: 'zy' }); s.quad([-10.3, 2.39, 2.17], [10.3, 2.39, 2.17], [10.3, 2.45, 2.17], [-10.3, 2.45, 2.17], SLIT);
    for (const q of [-4.5, 3]) s.lamp({ at: [q, 2.8, 2.9], colour: WARM, power: 44, reach: 9, kind: 'room' });
  });
  // the floor of the passage goes on from the bridge, 13 m wide at the street and narrower inwards
  const strip = (xa: number, xb: number, za: [number, number], zb: [number, number], by: Paint): void => wet.quad([xa, Y + .025, za[1]], [xb, Y + .025, zb[1]], [xb, Y + .025, zb[0]], [xa, Y + .025, za[0]], by, { uv: [[xa, -za[1]], [xb, -zb[1]], [xb, -zb[0]], [xa, -za[0]]] });
  strip(75.1, 95.8, [133.3, 142], [137.3, 142], STONE); strip(75.1, 95.8, [145.2, 146.7], [142.6, 142.7], STONE); strip(75.1, 95.8, [142, 145.2], [142, 142.6], STRIP);
  const [px, pz, w] = GATE.post; s.box([px - w / 2 - .06, Y, pz - w / 2 - .06], [px + w / 2 + .06, Y + 5, pz + w / 2 + .06], PALE, { skip: 'yY' }); s.box([px - w / 2 - .12, Y, pz - w / 2 - .12], [px + w / 2 + .12, Y + .6, pz + w / 2 + .12], FOOT, { skip: 'y', bevel: .02 });
}

/** the tower's face, all the way round: a pale skin over the city's plain wall, one bronze-framed frosted window like the next, up to the top */
export function front(s: Shape): void {
  for (const n of ALL) { const { at, turn } = face(n, .1), afar = (AFAR as readonly number[]).includes(n); s.at(at, turn, () => {
    const h = WIDE / 2 + .03, lo = SILL[0] - Y, hi = SILL[1] - Y, floors = floorsOf(n), top = hi + floors * STOREY;
    // the wall over the street's walls: a slab with a slit of light under its cornice
    s.box([-h, lo, 0], [h, hi, .12], PALE, { skip: 'z' }); s.box([-h, lo - .02, 0], [h, lo + .3, .3], BRONZE, { skip: 'z' }); s.box([-h, hi - .2, 0], [h, hi + .18, .55], PALE, { skip: 'z', bevel: .03 }); s.quad([-h, hi - .34, .13], [h, hi - .34, .13], [h, hi - .24, .13], [-h, hi - .24, .13], SLIT);
    s.quad([-h, hi, 0], [h, hi, 0], [h, top, 0], [-h, top, 0], PALE); s.box([-.16 - h, hi, 0], [.16 - h, top, .34], PALE, { skip: 'zy' });
    for (let f = 0; f < floors; f++) { const y = hi + f * STOREY, near = f < 7 && !afar; if (f) if (near) s.box([-h, y - .1, 0], [h, y + .1, .16], PALE, { skip: 'z' }); else s.quad([-h, y - .1, .05], [h, y - .1, .05], [h, y + .1, .05], [-h, y + .1, .05], { ...PALE, tint: [.8, .76, .68] });
      for (let k = 0; k < 3; k++) { const x = (k - 1) * WIDE / 3 + (k - 1) * -.06, w = .72, a = y + .95, b = y + 3.05, lit = f < LIT, glass: Paint = lit ? { scan: 'plain', tint: [1, .6, .3], glow: .045 } : DARK;
        if (near) { for (const e of [-1, 1]) s.box([x + e * w - .05, a, 0], [x + e * w + .05, b, .13], BRONZE, { skip: 'z' }); s.box([x - w - .05, b - .03, 0], [x + w + .05, b + .06, .13], BRONZE, { skip: 'z' }); s.box([x - w - .14, a - .1, 0], [x + w + .14, a, .24], PALE, { skip: 'z' }); s.box([x - .02, a, .02], [x + .02, b, .08], BRONZE, { skip: 'zyY' }); }
        else s.quad([x - w - .08, a - .08, .06], [x + w + .08, a - .08, .06], [x + w + .08, b + .08, .06], [x - w - .08, b + .08, .06], BRONZE);
        const z = near ? .03 : .1; s.quad([x - w, a, z], [x + w, a, z], [x + w, b, z], [x - w, b, z], glass);
      } }
  }); }
}

/** what one bumps into: the railings, the lamp posts, the windows between the tower's feet, the shut gate; and the plate he walks on */
export function solids(shut: boolean, walk = false): Solid[] {
  const { x: [x0], z: [z0, z1] } = BRIDGE, rot = (turn: number): Solid['rot'] => ({ x: 0, y: Math.sin(turn * RAD / 2), z: 0, w: Math.cos(turn * RAD / 2) });
  const across = ({ at: [x, , z], turn }: { at: V3; turn: number }, hx: number): Solid => ({ x, y: Y + 2.5, z, hx, hy: 2.5, hz: .2, rot: rot(turn), tone: 'wall' });
  return [...(shut ? [across({ at: [SHUT.x + .15, Y, SHUT.z], turn: -90 }, SHUT.half + .1), across({ at: [EAST.x + .08, Y, EAST.z], turn: 90 }, SHUT.half + .1)] : []), ...BAYS.map((n) => across(face(n, -.5), 2.8)),
    ...runs(walk).map(({ at: [x, , z], turn, long }): Solid => ({ x: x + Math.cos(turn * RAD) * long / 2, y: Y + .56, z: z - Math.sin(turn * RAD) * long / 2, hx: long / 2, hy: .57, hz: .16, rot: rot(turn), tone: 'wall' })),
    ...LAMPS.flatMap((q) => [z0 + .55, z1 - .55].map((z): Solid => ({ x: x0 + q, y: Y + 1.6, z, hx: .1, hy: 1.6, hz: .1, tone: 'wall' }))),
    { x: (PLATE.x[0] + PLATE.x[1]) / 2, y: Y - .15, z: (PLATE.z[0] + PLATE.z[1]) / 2, hx: (PLATE.x[1] - PLATE.x[0]) / 2, hy: .15, hz: (PLATE.z[1] - PLATE.z[0]) / 2, tone: 'wall' }];
}
