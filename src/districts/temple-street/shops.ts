// The workshops under the ceiling: open to the way in front, one room deep, and somebody's room over it. The first two are the gold beater's and the coil
// maker's. They stand where the city has its small houses, and are as solid as those.
import { Quaternion, Vector3 } from 'three/webgpu';
import { hash2 } from '../../core/rng';
import { P, type Paint, type Shape, type V3 } from '../../one/m4/paints';
import { lantern, shutFront, signBoard, wallWith, window } from '../../look/parts/parts';
import { coil } from './coils';
import { sticks } from './hollow';
import { HOUSES } from './where';

const WALL: Paint = { scan: 'plaster-mossy', tint: [0.62, 0.5, 0.4], grime: 1, wet: 0 }, RED: Paint = { ...P.red, tint: [1.5, 0.34, 0.26], grime: 0.8, wet: 0.1 }, WOOD: Paint = { ...P.wood, tint: [0.8, 0.62, 0.46] }, GOLD: Paint = { scan: 'plain', tint: [0.95, 0.6, 0.16], metal: 1, wet: 0.55 }, PAPER: Paint = { scan: 'plain', tint: [0.42, 0.33, 0.2], wet: 0 }, STEEL: Paint = { scan: 'plain', tint: [0.3, 0.3, 0.31], metal: 1, wet: 0.4 };
const OPEN = { high: 2.9, deep: 1.9 } as const, CANDLE = [1, 0.6, 0.26] as const;

/** a shop's shell, its front at z = 0 and its room behind it */
function shell(s: Shape, half: number, high: number, sign: string, shut: boolean): void {
  const w = half - 0.28, d = OPEN.deep, back = -6.6, f = OPEN.high; wallWith(s, [-half, 0, half, high], [[-w, 0, w, f], [-0.75, 5.1, 0.75, 6.6]], WALL, 0.3);
  s.box([-half, 0, back], [-half + 0.02, high, 0], WALL, { skip: 'yYzZX' }); s.box([half - 0.02, 0, back], [half, high, 0], WALL, { skip: 'yYzZx' });
  if (shut) s.at([0, 0, 0], 0, () => shutFront(s, { wide: w * 2, high: f, tint: [0.5, 0.34, 0.26] }));
  else { s.box([-w, 0, -d - 0.1], [w, f, -d], { ...WALL, tint: [0.42, 0.33, 0.27] }, { skip: 'yYxXz' }); for (const k of [-1, 1]) s.box([k > 0 ? w : -w - 0.1, 0, -d], [k > 0 ? w + 0.1 : -w, f, -0.3], { ...WALL, tint: [0.42, 0.33, 0.27] }, { skip: 'yYzZ' + (k > 0 ? 'X' : 'x') }); s.box([-w, f, -d], [w, f + 0.1, -0.3], WOOD, { skip: 'YxXzZ' }); }
  for (const x of [-half + 0.14, half - 0.14]) s.box([x - 0.14, 0, 0], [x + 0.14, f + 0.5, 0.12], RED, { bevel: 0.02, skip: 'yz' });
  s.at([0, 0, 0], 0, () => window(s, { at: [-0.75, 5.1], wide: 1.5, tall: 1.5, lit: shut ? 0.35 : 0, room: 3, tint: [0.9, 0.45, 0.3] }));
  // a lean-to of tiles over the front and a roof that sheds the ash
  for (const [y, out, over] of [[f + 0.95, 0.95, 0.25], [high + 0.1, 0.8, 0.35]] as const) { const e: V3 = [-half - over, y - 0.42, out], g: V3 = [half + over, y - 0.42, out], h: V3 = [half + over, y, 0], i: V3 = [-half - over, y, 0]; s.quad(e, g, h, i, { ...P.tiles, tint: [0.5, 0.42, 0.36], grime: 1 }); s.quad([g[0], g[1] - 0.05, g[2]], [e[0], e[1] - 0.05, e[2]], [i[0], i[1] - 0.05, 0], [h[0], h[1] - 0.05, 0], WOOD); s.box([-half - over, y - 0.5, out - 0.04], [half + over, y - 0.4, out + 0.03], WOOD, { bevel: 0.01 }); for (let x = -half; x <= half + 0.01; x += half / 3) s.box([x - 0.035, y - 0.46, 0], [x + 0.035, y - 0.38, out - 0.05], WOOD); }
  s.box([-half - 0.3, high, back - 0.2], [half + 0.3, high + 0.12, 0.02], { ...P.roof, tint: [0.42, 0.36, 0.32], grime: 1 }, { skip: 'y' });
  s.at([0, f + 0.98, 0.14], 0, () => signBoard(s, sign, { wide: 1.5, tall: 0.75 }));
}
/** A house's side, `long` deep: posts and rails of dark timber over plaster, planks and sacks against it, a window high up */
function flank(s: Shape, long: number, high: number, seed: number): void {
  for (const x of [0.12, long / 3, (long * 2) / 3, long - 0.12]) s.box([x - 0.11, 0, 0], [x + 0.11, high, 0.07], WOOD, { bevel: 0.02, skip: 'yYz' }); for (const y of [0.16, 3.05, 5.6, high - 0.2]) s.box([0, y - 0.12, 0], [long, y + 0.12, 0.09], WOOD, { bevel: 0.02, skip: 'z' });
  s.box([0.23, 0.28, 0], [long - 0.23, 1.15, 0.03], { ...P.planks, tint: [0.42, 0.3, 0.2] }, { skip: 'yz' }); const x = long / 3 + 0.3; s.at([x + 0.65, 3.55, 0.05], 0, () => window(s, { at: [-0.6, 0], wide: 1.2, tall: 1.35, lit: seed % 2 ? 0.5 : 0, room: 2 + seed, tint: [0.9, 0.45, 0.3], cage: seed % 2 === 1 }));
  for (let i = 0; i < 7; i++) { const u = long - 0.5 - i * 0.13, h = 1.9 + hash2(seed, i) * 0.9; s.at([u, 0, 0.16], 0, () => s.box([-0.055, 0.02, 0], [0.055, h, 0.03], { ...P.planks, tint: [0.62, 0.48, 0.32] }, { bevel: 0.006 }), new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.05)); }
  for (let i = 0; i < 5; i++) s.bill(Math.floor(hash2(seed, i + 20) * 12), [0.9 + hash2(seed, i + 30) * 0.9, 1.55 + hash2(seed, i + 40) * 0.9, 0.035 + i * 0.002], 0.36 + hash2(seed, i + 50) * 0.2);
}
/** A block of stone, two hammers, and packets of leaf between sheets of paper. On the wall the finished squares */
function gold(s: Shape, half: number): void {
  const w = half - 0.28; s.box([-0.5, 0, -1.15], [0.1, 0.62, -0.6], P.stone, { bevel: 0.05 }); s.box([-0.32, 0.62, -1.02], [-0.08, 0.7, -0.78], PAPER, { bevel: 0.01 }); s.box([-0.3, 0.7, -1], [-0.1, 0.706, -0.8], GOLD);
  s.tube([[-0.02, 0.66, -0.7], [0.36, 0.76, -0.5]], 0.018, WOOD, 6, true); s.box([-0.1, 0.62, -0.78], [0.02, 0.76, -0.66], STEEL, { bevel: 0.02 });
  s.box([w - 0.85, 0, -1.5], [w - 0.1, 0.86, -0.35], WOOD, { bevel: 0.015 }); for (let i = 0; i < 6; i++) s.box([w - 0.75 + (i % 2) * 0.32, 0.86, -1.38 + Math.floor(i / 2) * 0.33], [w - 0.52 + (i % 2) * 0.32, 0.89 + hash2(i, 61) * 0.1, -1.15 + Math.floor(i / 2) * 0.33], i % 3 ? PAPER : GOLD, { bevel: 0.006 });
  for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) if (hash2(r + 60, k) < 0.86) { const x = -w + 0.28 + k * 0.33, y = 1.12 + r * 0.36, t = (hash2(r, k + 70) - 0.5) * 0.03; s.box([x, y, -OPEN.deep], [x + 0.25, y + 0.25, -OPEN.deep + 0.02 + t], GOLD, { skip: 'z' }); }
  s.tube([[0.1, OPEN.high, -1], [0.1, 2.25, -1]], 0.006, P.black, 4); s.tube([[0.1, 2.25, -1], [0.1, 2.12, -1]], 0.045, { scan: 'plain', tint: CANDLE, glow: 0.9 }, 9, true); s.lamp({ at: [0.1, 2, -0.75], colour: CANDLE, power: 24, reach: 6, kind: 'room' });
}
/** Dough in a trough, coils that dry lying on racks, and bundles of sticks that stand open like flowers */
function maker(s: Shape, half: number): void {
  const w = half - 0.28; for (const x of [-w + 0.1, 0.35]) for (let r = 0; r < 5; r++) { const y = 0.45 + r * 0.42; s.box([x, y, -1.75], [x + 1.35, y + 0.025, -0.75], P.planks); if (r < 4) for (let k = 0; k < 1; k++) s.at([x + 0.68, y + 0.05, -1.25], r * 50, () => flat(s, 0.44)); }
  for (const x of [-w + 0.1, -w + 1.42, 0.35, 1.67]) for (const z of [-1.73, -0.79]) s.box([x, 0, z], [x + 0.04, 2.4, z + 0.04], WOOD, { skip: 'yY' });
  s.at([half - 0.75, 0, 0.62], 0, () => bundle(s, 1)); s.at([half - 1.3, 0, 0.75], 0, () => bundle(s, 2)); s.at([-half + 0.62, 0, 0.6], 0, () => bundle(s, 3));
  s.at([-0.1, 1.95, 0.55], 0, () => coil(s, { r: 0.4, turns: 7, left: 1, from: 1 })); s.tube([[-0.1, 2.44, 0.55], [-0.1, 3.4, 0.55]], 0.006, P.black, 3);
  sticks(s, -0.1, 0.02, 0.35, 5, 77);
}
/** a coil as it is laid to dry, not yet drawn out */
function flat(s: Shape, r: number): void { const n = 90; s.tube(Array.from({ length: n + 1 }, (_, i): V3 => { const u = 0.08 + (i / n) * 0.92, a = u * 7 * Math.PI * 2; return [Math.cos(a) * r * u, 0, Math.sin(a) * r * u]; }), 0.013, { scan: 'plain', tint: [0.4, 0.24, 0.1], wet: 0 }, 4); }
function bundle(s: Shape, seed: number): void {
  s.box([-0.16, 0, -0.16], [0.16, 0.3, 0.16], WOOD, { bevel: 0.01 }); for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.28 * 5, u = Math.sqrt((i + 1) / 46), k = 0.3 * u, h = 1.02 - 0.16 * u + hash2(seed, i) * 0.03, m: V3 = [Math.cos(a) * 0.05 * u, 0.52, Math.sin(a) * 0.05 * u], e: V3 = [Math.cos(a) * k, h, Math.sin(a) * k]; s.tube([[Math.cos(a) * 0.1 * u, 0.25, Math.sin(a) * 0.1 * u], m], 0.005, { scan: 'plain', tint: [0.42, 0.03, 0.02], wet: 0 }, 3); s.tube([m, e], 0.0075, { scan: 'plain', tint: [0.5, 0.33, 0.1], wet: 0 }, 4, true); }
  s.tube([[0, 0.5, 0], [0, 0.55, 0]], 0.065, { scan: 'plain', tint: [0.55, 0.04, 0.03], wet: 0 }, 9);
}
/** white paper lanterns by the door, as a house of mourning has them */
const lamps = (s: Shape, half: number): void => { for (const k of [-1, 1]) s.at([k * (half - 0.14), 2.75, 0.5], 0, () => { lantern(s, { size: 0.21, colour: [1, 0.74, 0.44] }); s.tube([[0, 0.5, 0], [0, 0.5, -0.5]], 0.014, P.iron, 5); }); };
export function shops(s: Shape): void {
  for (const [i, h] of HOUSES.entries()) s.at([h.front, 0, h.s], 90, () => { lamps(s, h.half); s.at([h.half, 0, 0], 90, () => flank(s, 6.6, h.high, i * 2 + 1)); s.at([-h.half, 0, -6.6], -90, () => flank(s, 6.6, h.high, i * 2 + 2)); });
  const [a, b] = HOUSES; s.at([a.front, 0, a.s], 90, () => { shell(s, a.half, a.high, 'gold-leaf', false); gold(s, a.half); }); s.at([b.front, 0, b.s], 90, () => { shell(s, b.half, b.high, 'incense-coils', false); maker(s, b.half); });
}
