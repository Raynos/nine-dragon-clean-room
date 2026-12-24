// The fronts of the White Wards: a skin of white tile three storeys high before every bay, a door left of the steps, a window over them. Behind ten of
// them the city left a room empty; those are real (room.ts). The others are shut doors, shutters and panes before somebody's home.
import { hash2 } from '../../core/rng';
import { ROOMS } from '../../look/parts/panes';
import { DOOR, door, neonSign, pipes, plant, shutFront, signBoard, wallWith, window, type Hole } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { CLOTH, L, W, type RGB } from './paint';
import { BEDS, liftOf, machineOf } from './beds';
import { bare, cabinet, hose, sleeper } from './room';
import { eye, foot, tooth, type Glow } from './signs';
import { TOP } from './tower';
import { HALF, LEVEL, RAD, STEP, aside, on, turnOf } from './where';

/** `room`: one goes in there, and its door, cloth and lamp are the room's own (indoors.ts) */
export type Kind = 'gate' | 'glass' | 'open' | 'door' | 'room' | 'shut' | 'pane' | 'yard';
export interface Front { bay: number; kind: Kind; /** over the ground floor: how many cells of windows */ cells?: 1 | 2; cloth?: RGB; /** the room behind a pane */ room?: number; seed: number }
/** the first street, from the head of the eastern bridge up to the white door */
export const FRONTS: readonly Front[] = [
  { bay: -1, kind: 'gate', seed: 1 }, { bay: 0, kind: 'room', seed: 2 }, { bay: 1, kind: 'door', cloth: CLOTH.rose, seed: 3 }, { bay: 2, kind: 'open', cloth: CLOTH.white, seed: 4 },
  { bay: 3, kind: 'glass', seed: 5 }, { bay: 4, kind: 'glass', seed: 6 }, { bay: 5, kind: 'open', cloth: CLOTH.white, seed: 7 }, { bay: 6, kind: 'gate', seed: 8 }, { bay: 7, kind: 'pane', cloth: CLOTH.blue, room: ROOMS.goods, seed: 9 },
  { bay: 8, kind: 'open', cloth: CLOTH.straw, seed: 10 }, { bay: 9, kind: 'open', cloth: CLOTH.rose, seed: 11 }, { bay: 10, kind: 'pane', cloth: CLOTH.green, room: ROOMS.tailor, seed: 12 }, { bay: 11, kind: 'room', seed: 13 }, { bay: 12, kind: 'yard', seed: 14 }, { bay: 13, kind: 'open', seed: 15 },
];
/** gates of the city's own: the bridge from the east, the great arch, the bridge to the west */ const GATES = new Set([-1, 6, -12]); /** rooms as high as those */ const YARDS = new Set([12, -9, -10, /* the bath house (../ring-above) */ 16, 17]);
export interface Kit { s: Shape; glow: Glow }
/** what glows is in shapes of its own: they go wherever the wall goes */
export function along({ s, glow }: Kit, where: V3, turn: number, draw: () => void): void { Object.values(glow).reduce<() => void>((then, g) => () => g.at(where, turn, then), () => s.at(where, turn, draw))(); }
/** where a front is open at the ground, metres along it, and how high */
export function mouth({ kind }: Pick<Front, 'kind'>): Hole | null { const a = aside(-0.3) - 0.02; return kind === 'gate' || kind === 'yard' ? [-a, 0, a, 4.6] : kind === 'glass' ? [-a, 0.62, a, 3.3] : kind === 'open' ? [-a, 0, LEVEL + 0.2, 2.9] : kind === 'pane' ? [-2.2, 0.0, LEVEL + 0.1, 2.75] : kind === 'shut' ? [-2.2, 0, LEVEL, 2.7] : [-1.75, 0, -1.75 + DOOR.wide, DOOR.high]; }

/** the first ledge of a front stands so high */ const ledge = (bay: number): number => (GATES.has(bay) || YARDS.has(bay) ? 4.6 : 3.5);
/** The glass pipe with the clinic's air: along every front between the ledge and the windows, and up beside the drains to the next, five steps higher */
function air({ s, glow }: Kit, bay: number, far: boolean): void {
  const y = ledge(bay) + 0.32, up = ledge(bay + 1) + 0.32 + STEP, w = HALF + 0.02, x = w - 0.62, z = 0.15, sides = far ? 5 : 8, glass: Paint = { scan: 'plain', tint: [1, 1, 1] };
  glow.air.tube([[-w, y, z], [x - 0.08, y, z], [x, y + 0.08, z], [x, up - 0.08, z], [x + 0.08, up, z], [w, up, z]], 0.036, glass, sides);
  if (!far) for (const q of [-1.9, 0, x - 0.25]) { s.box([q - 0.02, y - 0.06, 0], [q + 0.02, y + 0.06, z + 0.05], W.chrome); }
}
/** white tiles with a band of jade to the hip, three storeys and their ledges */
function skin(k: Kit, f: Front, far: boolean): void {
  const { s, glow } = k, r = (n: number): number => hash2(f.seed + 40, n), hole = mouth(f), up: { hole: Hole; lit: number; room: number }[] = [], base = hole && hole[3] > 4 ? 4.6 : 3.5, w = HALF + 0.02;
  // over the steps, where no door can stand, a window at a grown man's height above the topmost one
  const low: Hole[] = hole ? [hole] : []; if (hole && hole[2] < 1 && f.kind !== 'open') low.push([0.85, 1.75, 2.2, 3.0]); if (f.kind === 'open') low.push([LEVEL + 0.55, 1.35, 2.15, 2.9]);
  for (let q = 0; q < 2; q++) { const y = base + 0.62 + q * 3.05, tall = Math.min(1.95, TOP - y - 0.35); if (tall < 0.9) continue; for (const x of [-1.24, 1.24]) { const h = 0.86 + r(q * 5 + x) * 0.14; up.push({ hole: [x - h, y, x + h, y + tall], lit: r(q * 7 + x + 3) < 0.78 ? 0.6 + r(q + x) * 0.3 : 0, room: r(q * 9 + x + 5) < 0.6 ? ROOMS.bedroom : ROOMS.corridor }); } }
  const holes = [...low, ...up.map((q) => q.hole)]; wallWith(s, [-w, 0, w, TOP], holes, W.tile, 0.3);
  let x = -w; for (const h of [...low.filter((q) => q[1] < 1.2), [w, 0, w, 9] as Hole].sort((a, b) => a[0] - b[0])) { const top = 1.28; if (h[0] - x > 0.03) { s.box([x, 0, 0], [h[0], top, 0.014], W.jade, { skip: 'z' }); s.box([x, top, 0], [h[0], top + 0.05, 0.02], W.line, { skip: 'z' }); } if (h[1] > 0.1 && h[1] < 1.2) s.box([h[0], 0, 0], [h[2], h[1] - 0.05, 0.014], W.jade, { skip: 'z' }); x = Math.max(x, h[2]); }
  for (const y of [base, base + 3.05, TOP - 0.06]) if (y < TOP) s.box([-w, y, -0.05], [w, y + 0.13, y > TOP - 1 ? 0.24 : 0.12], W.wall, { bevel: 0.02 });
  for (const [i, q] of up.entries()) {
    const [a, b, c, d] = q.hole; window(s, { at: [a, b], wide: c - a, tall: d - b, lit: q.lit, room: q.room, panes: far ? 2 : 3, tint: [2, 1.96, 1.75] });
    // the tube over each window: from the other side of the hollow it is these that one sees breathing
    s.box([a + 0.1, d + 0.1, 0], [c - 0.1, d + 0.16, 0.1], W.enamel, { skip: 'z' }); glow.cold.tube([[a + 0.14, d + 0.08, 0.06], [c - 0.14, d + 0.08, 0.06]], 0.022, { scan: 'plain', tint: [1, 1, 1] }, far ? 4 : 6, true);
    if (!far && r(i + 60) < 0.55) for (const e of [0.25, 0.7]) s.at([a + (c - a) * e, b, 0.05], 0, () => plant(s, { size: 0.24 + r(i + e) * 0.1, seed: f.seed * 3 + i }));
  }
  s.at([w - 0.28, 0, 0.0], 0, () => pipes(s, { from: 1.4, to: TOP, count: far ? 1 : 2, radius: 0.045, paint: W.frame }));
  air(k, f.bay, far);
  // white steel in the ground floor's openings
  for (const h of low.slice(1)) { window(s, { at: [h[0], h[1]], wide: h[2] - h[0], tall: h[3] - h[1], lit: f.kind === 'open' ? 0 : 0.85, room: ROOMS.corridor, tint: [2, 1.96, 1.75], panes: 2 }); }
}
/** a cold tube under a white hood at the height of a lintel, and what it gives */
function strip(k: Kit, x: number, y: number, wide: number, power = 6): void { k.s.box([x - wide / 2, y, 0.02], [x + wide / 2, y + 0.07, 0.2], W.enamel, { bevel: 0.012 }); k.glow.cold.tube([[x - wide / 2 + 0.05, y - 0.02, 0.11], [x + wide / 2 - 0.05, y - 0.02, 0.11]], 0.024, { scan: 'plain', tint: [1, 1, 1] }, 6, true); k.s.lamp({ at: [x, y - 0.35, 1.7], colour: L.cold, power, reach: 8.5, kind: 'lamp' }); }
/** A clinic's blind: stripes of white and one colour on two arms, thin enough that day comes through. The wall is at z 0 */
function blind(s: Shape, { wide, out, drop, tint, far }: { wide: number; out: number; drop: number; tint: RGB; far: boolean }): void {
  const n = Math.max(4, Math.round(wide / 0.3)), rows = far ? 1 : 4, y = (t: number, x: number): number => -drop * t - Math.sin(t * Math.PI) * 0.045 * (0.6 + 0.4 * Math.cos(x * 5)), plain: RGB = [0.82, 0.84, 0.78];
  for (let i = 0; i < n; i++) {
    const x0 = -wide / 2 + (wide * i) / n, x1 = x0 + wide / n, c = i % 2 ? plain : tint, up: Paint = { scan: 'plain', tint: c, wet: 0.05 }, low: Paint = { scan: 'plain', tint: [c[0] * 0.9, c[1] * 0.88, c[2] * 0.82], glow: 0.035 };
    for (let j = 0; j < rows; j++) { const a = j / rows, b = (j + 1) / rows, p: V3[] = [[x0, y(b, x0), out * b], [x1, y(b, x1), out * b], [x1, y(a, x1), out * a], [x0, y(a, x0), out * a]]; s.quad(p[0]!, p[1]!, p[2]!, p[3]!, up); s.quad(p[1]!, p[0]!, p[3]!, p[2]!, low); }
    const l = y(1, x0), r = y(1, x1), e = 0.2, m = (x0 + x1) / 2; for (const [u, v, h, g] of [[x0, m, 0.6, 1], [m, x1, 1, 0.6]] as const) { const q: V3[] = [[u, l - e * h, out + 0.01], [v, r - e * g, out + 0.01], [v, r, out], [u, l, out]]; s.quad(q[0]!, q[1]!, q[2]!, q[3]!, up); s.quad(q[1]!, q[0]!, q[3]!, q[2]!, low); }
  }
  for (const x of [-wide / 2 + 0.05, wide / 2 - 0.05]) s.tube([[x, -drop - 0.5, 0], [x, -drop - 0.05, out * 0.95]], 0.014, W.chrome, 5); s.tube([[-wide / 2, -drop - 0.03, out - 0.02], [wide / 2, -drop - 0.03, out - 0.02]], 0.018, W.chrome, 6);
}
/** white steel round a real opening, bars across it if it is glazed */
function frame(s: Shape, [a, b, c, d]: Hole, n: number, glazed = true): void {
  for (const x of [a, c - 0.06]) s.box([x, b, -0.17], [x + 0.06, d, -0.05], BAR, { bevel: 0.008 }); for (const y of glazed ? [b, d - 0.06] : [d - 0.06]) s.box([a, y, -0.17], [c, y + 0.06, -0.05], BAR, { bevel: 0.008 });
  if (glazed) { for (let i = 1; i < n; i++) { const x = a + ((c - a) * i) / n; s.box([x - 0.022, b, -0.14], [x + 0.022, d, -0.08], BAR); } s.box([a, b + (d - b) * 0.7, -0.14], [c, b + (d - b) * 0.7 + 0.04, -0.08], BAR); }
}
/** a sign on an iron arm over the walk; its faces look down the street and up it */
function over(k: Kit, x: number, y: number, z: number, size: number, draw: () => void, colour: RGB): void {
  const { s } = k; s.tube([[x, y + size + 0.22, 0], [x, y + size + 0.22, z + 0.5]], 0.04, W.iron, 7); s.tube([[x, y + size + 1.3, 0], [x, y + size + 0.24, z]], 0.014, W.iron, 5); for (const q of [-0.35, 0.35]) s.tube([[x, y + size + 0.22, z + q], [x, y + size - 0.12, z + q * 0.7]], 0.012, W.chrome, 5);
  along(k, [x, y, z], 90, draw); for (const q of [-1, 1]) s.lamp({ at: [x + q * 0.9, y + size / 2, z], colour, power: 8, reach: 7, kind: 'sign' });
}
/** what is behind and before each of the first street's fronts */
const OCHRE: Paint = { scan: 'plain', tint: [1.3, 0.82, 0.12], wet: 0.12 }, BOARD: Paint = { scan: 'plain', tint: [0.003, 0.055, 0.057], wet: 0.4, glow: 0.05 }, EDGE: Paint = { scan: 'plain', tint: [0.02, 0.045, 0.047], wet: 0.4 }, BAR: Paint = { ...W.frame, tint: [0.13, 0.185, 0.18] };
const KETTLE: Paint = { scan: 'plain', tint: [0.66, 0.42, 0.17], metal: 1, wet: 0.6 };
const INSIDE: Readonly<Record<number, (k: Kit) => void>> = {
  // the head of the bridge: two pillars of tile, the board of the ring over them
  [-1]: ({ s, glow }) => {
    s.at([0, 4.75, 0.16], 0, () => signBoard(s, 'clinic', { wide: 0.8, tall: 1.6, glow: 0.7, light: L.cold }));
    // its two long walls in the street's own tiles, and on the uphill one, which fills half of what he sees as he arrives, the clinic's air goes by in two pipes
    const long = 6.1 / Math.cos(7.5 * RAD); for (const q of [1, -1]) s.at([q * (aside(-3.35) + 0.05), 0, -3.35], -q * 97.5, () => { s.box([-long / 2, 0, 0], [long / 2, 1.28, 0.03], W.jade, { skip: 'z' }); s.box([-long / 2, 1.28, 0], [long / 2, 1.33, 0.038], W.line, { skip: 'z' }); s.box([-long / 2, 1.33, 0], [long / 2, 4.6, 0.03], W.tile, { skip: 'z' }); });
    const glass: Paint = { scan: 'plain', tint: [1, 1, 1] }, by = (z: number, y: number): V3 => [aside(z) - 0.09, y, z]; for (const [y, z] of [[2.62, -0.75], [2.84, -0.53]] as const) glow.air.tube([by(z, 4.6), by(z, y + 0.1), by(z - 0.1, y), by(-6.3, y)], 0.036, glass, 8); for (const z of [-1.5, -3.4, -5.3]) { const [x] = by(z, 0); s.box([x - 0.05, 2.54, z - 0.03], [x + 0.13, 2.92, z + 0.03], W.chrome); }
    for (const z of [-1.7, -4.6]) s.lamp({ at: [aside(z) - 0.95, 2.75, z], colour: [0.5, 1, 0.82], power: 6.5, reach: 6.5, kind: 'room', inside: true });
  },
  // the chemist: a counter of enamel, two walls of bottles
  2: ({ s, glow }) => {
    bare(s, glow.cold, { deep: 4.2 }); /* (at the very front, so that he drinks out in the street: inside, a wall fills half the picture) */ s.box([-2.05, 0.03, -0.6], [0.5, 0.94, -0.1], W.jade, { bevel: 0.02 }); s.box([-2.07, 0.94, -0.67], [0.53, 0.99, -0.03], W.chrome, { bevel: 0.012 });
    // two brass kettles on a low stove
    s.box([-1.95, 0.99, -0.55], [-0.75, 1.07, -0.15], W.black, { bevel: 0.012 });
    for (const x of [-1.65, -1.05]) { s.tube([[x, 1.07, -0.35], [x, 1.1, -0.35]], 0.15, W.iron, 14, true); s.tube([[x, 1.1, -0.35], [x, 1.32, -0.35]], 0.14, KETTLE, 16, true); s.tube([[x, 1.32, -0.35], [x, 1.36, -0.35]], 0.09, KETTLE, 14, true); s.tube([[x, 1.36, -0.35], [x, 1.4, -0.35]], 0.022, W.black, 8, true); s.tube([[x + 0.12, 1.16, -0.35], [x + 0.21, 1.24, -0.35], [x + 0.25, 1.33, -0.35]], 0.02, KETTLE, 7); s.tube([[x - 0.12, 1.3, -0.35], [x - 0.09, 1.47, -0.35], [x + 0.09, 1.47, -0.35], [x + 0.12, 1.3, -0.35]], 0.011, W.black, 6); }
    s.at([1.75, 5.0, 0.24], 0, () => neonSign(s, '藥', { size: 0.8, colour: [0.25, 1, 0.55], power: 9, round: true, board: W.enamel }));
  },
  // the ward: beds along the wall between the bays, at the head of each a machine. One looks in and nobody looks out
  3: (k) => ward(k, 1),
  4: (k) => { ward(k, 2); along(k, [-2.44, 1.5, 0.02], 0, () => watches(k)); },
  // where they wait: a bench outside and two within, a number on the wall, and at the back the door to the ward
  5: ({ s, glow }) => {
    bare(s, glow.cold, { deep: 5.6 }); s.at([-1.86, 0.03, -2.45], -82.5, () => sleeper(s, 3));
    s.at([-1, 0.03, -5.58], 0, () => { s.box([-0.95, 0, 0], [0.95, 2.3, 0.07], W.frame, { bevel: 0.012 }); for (const q of [-1, 1]) { s.box([q > 0 ? 0.02 : -0.88, 0.02, 0.05], [q > 0 ? 0.88 : -0.02, 2.22, 0.1], { scan: 'metal-green', tint: [1, 1.7, 1.5], wet: 0.4, grime: 0.3 }, { bevel: 0.012 }); s.tube([[q * 0.45, 1.6, 0.09], [q * 0.45, 1.6, 0.115]], 0.19, W.chrome, 18, true); s.tube([[q * 0.45, 1.6, 0.11], [q * 0.45, 1.6, 0.12]], 0.16, { scan: 'plain', tint: [0.6, 0.8, 0.82], glow: 0.22 }, 18, true); s.box([q * 0.1 - 0.03, 0.85, 0.1], [q * 0.1 + 0.03, 1.2, 0.13], W.chrome, { bevel: 0.01 }); } });
    // the sister's desk
    s.at([1.15, 0.03, -3.35], 0, () => { s.box([-0.7, 0, -0.3], [0.7, 0.8, 0.3], W.enamel, { bevel: 0.02 }); s.box([-0.76, 0.8, -0.36], [0.76, 0.85, 0.36], W.wood, { bevel: 0.012 }); s.box([-0.5, 0.85, -0.15], [-0.05, 0.88, 0.17], W.sheet, { bevel: 0.006 }); s.tube([[0.45, 0.85, 0], [0.45, 1.15, 0], [0.3, 1.24, 0.05]], 0.01, W.chrome, 5); s.box([0.12, 1.2, -0.03], [0.42, 1.25, 0.13], { scan: 'plain', tint: [0.08, 0.36, 0.26], wet: 0.6 }, { bevel: 0.015 }); s.lamp({ at: [0.27, 1.12, 0.1], colour: L.home, power: 6, reach: 3, kind: 'lamp' }); });
  },
  6: ({ s }) => { for (const q of [-1, 1]) s.at([q * 1.9, 2.9, 0.15], 0, () => { s.box([-0.12, 0, -0.1], [0.12, 0.34, 0.12], W.frame, { bevel: 0.02 }); s.box([-0.09, 0.03, 0.1], [0.09, 0.3, 0.15], { scan: 'plain', tint: L.home, glow: 0.7 }); s.lamp({ at: [0, 0, 0.6], colour: L.home, power: 8, reach: 7, kind: 'lamp' }); }); },
  // spectacles by the hundred, and the eye over them
  7: (k) => { over(k, 1.55, 4.0, 2.0, 1.12, () => eye(k.s, k.glow.eye), L.eye); },
  // the bone-setter: a mat, four stools, jars of something brown, a rail to hold on to
  8: ({ s, glow }) => {
    bare(s, glow.cold, { deep: 4.4, warm: true }); const straw = { ...W.wood, tint: [1.9, 1.5, 0.85] as RGB }; s.box([-0.55, 0.03, -3.4], [0.75, 0.42, -1.4], W.wood, { bevel: 0.02 }); s.box([-0.5, 0.42, -3.35], [0.7, 0.46, -1.45], straw, { bevel: 0.015 }); s.box([-0.2, 0.46, -3.3], [0.4, 0.58, -3.0], W.leather, { bevel: 0.05 });
    for (const [x, z] of [[-1.7, -1.0], [-1.75, -1.7], [1.5, -1.2]] as const) { s.tube([[x, 0.03, z], [x, 0.44, z]], 0.13, W.wood, 9, true); s.tube([[x, 0.44, z], [x, 0.48, z]], 0.18, W.leather, 14, true); }
    s.tube([[-1.9, 2.3, -2.2], [1.9, 2.3, -2.2]], 0.03, W.chrome, 8, true); for (const x of [0.1, 0.5]) { s.tube([[x, 2.3, -2.2], [x, 1.75, -2.2]], 0.008, W.rubber, 5); s.tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [x + Math.sin(a) * 0.09, 1.66 + Math.cos(a) * 0.09, -2.2] as const; }), 0.012, W.chrome, 5); }
  },
  9: (k) => {
    const { s, glow } = k; bare(s, glow.cold, { deep: 4.8 });
    over(k, 1.5, 3.95, 2.1, 1.66, () => tooth(s, glow.tooth), L.tooth); s.at([-0.9, 3.02, 0.06], 0, () => signBoard(s, 'dentist-teeth', { wide: 1.9, tall: 0.46, glow: 0.35, light: L.cold }));
  },
  10: (k) => { over(k, 1.5, 3.9, 2.0, 1.72, () => foot(k.s, k.glow.foot), L.foot); },
  // a yard between two walls: laundry bins, stretchers on end, and whoever holds it
  12: ({ s, glow }) => { bare(s, glow.cold, { deep: 5.9, high: 4.5, lit: 1.4 }); },
  // the last room, and the white door in it
  13: ({ s, glow }) => { bare(s, glow.cold, { deep: 3.2, lit: 0.9 }); s.at([-0.9, 0.03, -3.18], 0, () => { s.box([-0.62, 0, 0], [0.62, 2.3, 0.07], W.frame, { bevel: 0.012 }); s.box([-0.54, 0.02, 0.04], [0.54, 2.22, 0.1], W.enamel, { bevel: 0.02 }); s.box([-0.34, 1.2, 0.1], [0.34, 1.95, 0.108], { scan: 'plain', tint: [0.8, 0.94, 1], glow: 0.4 }); s.box([0.36, 0.95, 0.1], [0.42, 1.2, 0.15], W.chrome, { bevel: 0.012 }); s.lamp({ at: [0, 1.6, 0.7], colour: L.cold, power: 12, reach: 4, kind: 'room' }); }); },
};
/** where whoever waits shall stand: an ochre line, worn off in places, and a pair of soles for each of them */
export const WAITS = [-0.65, -1.4, -2.15, -2.9, -3.6] as const;
function queue(s: Shape): void {
  const y = 0.046; for (let x = -3.75, n = 0; x < LEVEL - 0.1; n++) { const long = 0.16 + hash2(n, 61) * 0.5, wide = 0.065 + hash2(n, 62) * 0.03; const end = Math.min(x + long, LEVEL - 0.05), a = 2.4 - wide / 2, b = 2.4 + wide / 2; s.quad([x, y, b], [end, y, b], [end, y, a], [x, y, a], OCHRE); x += long + (hash2(n, 63) < 0.35 ? 0.09 : 0.012); }
  for (const x of WAITS) for (const q of [-1, 1]) { const z = 2.05 + q * 0.088, sole = (cx: number, long: number, wide: number): void => { const ring = Array.from({ length: 8 }, (_, i): V3 => [cx + Math.cos((i * Math.PI) / 4) * long, y, z - Math.sin((i * Math.PI) / 4) * wide]); for (const [a, b, c, d] of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]] as const) s.quad(ring[a]!, ring[b]!, ring[c]!, ring[d]!, OCHRE); }; sole(x + 0.05 + q * 0.03, 0.082, 0.052); sole(x - 0.09 + q * 0.03, 0.038, 0.037); }
}
/** The sign on the pier between the wards: a dark board, one open eye in a thin tube. It watches over whoever sleeps there, and goes dark with the lamps */
function watches({ s, glow }: Kit): void {
  s.box([-0.31, 0, 0], [0.31, 1.4, 0.1], EDGE, { bevel: 0.02 }); s.box([-0.285, 0.025, 0.09], [0.285, 1.375, 0.115], BOARD); const z = 0.14, y = 0.76, white: Paint = { scan: 'plain', tint: [1, 1, 1] }, lid = (q: number): V3[] => Array.from({ length: 13 }, (_, i) => { const u = i / 6 - 1; return [u * 0.25, y + q * 0.135 * (1 - Math.abs(u) ** 1.8), z] as const; });
  for (const q of [-1, 1]) glow.cold.tube(lid(q), 0.019, white, 6, true); glow.cold.tube(Array.from({ length: 17 }, (_, i) => [Math.cos((i * Math.PI) / 8) * 0.078, y + Math.sin((i * Math.PI) / 8) * 0.078, z] as const), 0.019, white, 6); glow.cold.tube([[0, y, z - 0.01], [0, y, z + 0.006]], 0.032, white, 12, true);
}
function ward({ s, glow }: Kit, seed: number): void {
  queue(s); const lift = liftOf(seed + 2); bare(s, glow.cold, { deep: 5.9, lift });
  for (const [i, b] of BEDS.filter((q) => q.bay === seed + 2).entries()) along({ s, glow }, [b.x, 0.03 + lift, b.z], b.turn, () => { sleeper(s, seed * 3 + i); hose(s); const { at, turn } = machineOf(b); along({ s, glow }, at, turn, () => cabinet(s, glow.air)); });
  s.box([-2.4, 0.0, -0.3], [2.4, 0.64, -0.24], W.jade);
}

/** `within`: what is behind and before it, if it is not of the first street (below.ts) */
export function front(k: Kit, f: Front, far = false, within = INSIDE[f.bay]): void {
  const { s } = k; along(k, on(f.bay, 0, 0, 0), turnOf(f.bay), () => {
    skin(k, f, far); const h = mouth(f); if (h) {
      const mid = (h[0] + h[2]) / 2, wide = h[2] - h[0];
      if (f.kind === 'glass') frame(s, h, 5); if (f.kind === 'open' || f.kind === 'gate' || f.kind === 'yard') frame(s, h, 1, false);
      if (f.kind === 'shut') s.at([mid, 0, 0], 0, () => shutFront(s, { wide, high: h[3], tint: [0.95, 1.12, 1.1] })); if (f.kind === 'door') s.at([mid, 0, 0], 0, () => door(s, { open: false, tint: [1.6, 2, 1.8], lamp: L.home }));
      if (f.kind === 'pane') { s.pane({ at: [h[0], 0.95, -0.2], wide, tall: h[3] - 0.95, room: f.room ?? ROOMS.goods, lit: 0.95 }); s.box([h[0], 0, -0.3], [h[2], 0.9, -0.02], W.jade); s.box([h[0] - 0.04, 0.9, -0.22], [h[2] + 0.04, 0.96, 0.12], W.chrome, { bevel: 0.012 }); frame(s, [h[0], 0.95, h[2], h[3]], 3); s.lamp({ at: [mid, 2.1, 0.5], colour: L.home, power: 14, reach: 5.5, kind: 'room' }); }
      if (f.cloth) s.at([mid, h[3] + 0.36, 0.02], 0, () => blind(s, { wide: wide + 0.35, /* (no further: the next bay lies a metre higher, and whoever goes up there has his lens where this hangs) */ out: far ? 1.1 : 0.85, drop: far ? 0.46 : 0.36, tint: f.cloth!, far }));
      if (!far) strip(k, f.kind === 'glass' ? 0 : 1.55, f.kind === 'gate' || f.kind === 'yard' ? 4.72 : 3.18, f.kind === 'glass' ? 2.6 : 1.1, f.kind === 'glass' ? 8 : 9); else if (f.bay % 2) s.lamp({ at: [0, 3, 1.2], colour: f.bay % 4 ? L.home : L.cold, power: 13, reach: 8, kind: 'lamp' });
    }
    if (!far) within?.(k);
  });
}
/** the rest of what one sees across and down the hollow: the upper half of this turn and what lies below bay `from`, for no nearer than 15 m */
/** `to`: what is higher has fronts of its own that are here as well (../ring-above) */
export function farFronts(k: Kit, from = -1, to = 23): void {
  const kinds: Kind[] = ['pane', 'door', 'shut', 'pane', 'door', 'glass'], cloths = Object.values(CLOTH), rooms = [ROOMS.tea, ROOMS.goods, ROOMS.herbs, ROOMS.noodles, ROOMS.corridor];
  for (let bay = -24; bay < Math.min(23, to + 1); bay++) { if (bay >= from && bay <= 13) continue; const r = (n: number): number => hash2(bay + 300, n), gate = GATES.has(bay), kind = gate ? 'gate' : kinds[Math.floor(r(1) * kinds.length)]!; front(k, { bay, kind: kind === 'glass' ? 'pane' : kind, room: rooms[Math.floor(r(2) * rooms.length)]!, cloth: r(3) < 0.75 && !gate && /* (the first two past the upper end hang where his lens is) */ bay !== 14 && bay !== 15 ? cloths[Math.floor(r(4) * cloths.length)] : undefined, seed: 60 + bay }, true); }
}
