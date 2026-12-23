// What the street kit doesn't know: gaming houses. Lacquered posts, paper windows with a light behind them, a curtain in the door, a tiled eave with lanterns; hers with
// the red door; the winding gate; strings of lanterns over the street; and its floor.
import type { Block } from '../../look/kit/block';
import { lantern, rail } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { ball } from '../../look/things/make';
import { DECKS, GATE, LANDINGS, LANE, HER, HERS, HOUSES, LONG, MASTS, NORTHWARD, OPEN_END, QUAY, RED, ROAD, ROW, SOUTHWARD, lies, on } from './where';

const plain = (r: number, g: number, b: number, more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint: [r, g, b], wet: 0.2, grime: 0.4, ...more });
const LACQUER = plain(0.2, 0.026, 0.018, { wet: 0.6 }), DARK: Paint = { scan: 'wood-dark', tint: [0.8, 0.62, 0.46], grime: 0.4, wet: 0.3 }, PAPER = plain(1, 0.56, 0.2, { glow: 0.16, grime: 0 }), WARMER = plain(1, 0.44, 0.13, { glow: 0.2, grime: 0 }), TILE: Paint = { scan: 'tile-brown', tint: [0.5, 0.44, 0.4], grime: 0.7, wet: 0.5 }, GOLD = plain(0.62, 0.38, 0.1, { metal: 1, wet: 0.6, grime: 0.1 }), IRON: Paint = { scan: 'metal-flaking', tint: [0.42, 0.4, 0.38], grime: 0.8, wet: 0.5 }, STONE: Paint = { scan: 'paving-blocks', tint: [0.8, 0.7, 0.58], grime: 0.6, wet: 0.3 }, CORD = plain(0.03, 0.025, 0.02);
const AMBER = [1, 0.5, 0.14] as const, ROSE = [1, 0.15, 0.17] as const;
/** a paper window between two posts: from x to x, lattice before a light */
function lattice(s: Shape, x0: number, x1: number, y0: number, y1: number, seed: number): void {
  const z = 0.2, n = Math.max(3, Math.round((x1 - x0) / 0.2)), m = Math.max(3, Math.round((y1 - y0) / 0.24)); s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], seed % 3 ? PAPER : WARMER);
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, w = i % n ? 0.011 : 0.03; s.box([x - w, y0, z + 0.004], [x + w, y1, z + 0.036], DARK, { skip: 'zyY' }); }
  for (let i = 0; i <= m; i++) { const y = y0 + ((y1 - y0) * i) / m, w = i % m ? 0.011 : 0.03; s.box([x0, y - w, z + 0.004], [x1, y + w, z + 0.03], DARK, { skip: 'zxX' }); }
}
/** a door bay with a split curtain, gold light behind and under it */
function curtain(s: Shape, x0: number, x1: number, hue: V3): void {
  s.quad([x0, 0.16, 0.06], [x1, 0.16, 0.06], [x1, 2.5, 0.06], [x0, 2.5, 0.06], plain(1, 0.42, 0.12, { glow: 0.1, grime: 0 })); const mid = (x0 + x1) / 2;
  for (const [a, b] of [[x0 + 0.03, mid - 0.02], [mid + 0.02, x1 - 0.03]] as const) { const n = 9, at = (i: number, y: number): V3 => [a + ((b - a) * i) / n, y, 0.24 + 0.03 * Math.sin(i * 2.1 + a * 7)]; for (let i = 0; i < n; i++) { const k = 0.75 + 0.35 * Math.abs(Math.sin(i * 1.7 + a)); s.quad(at(i, 0.95), at(i + 1, 0.95), at(i + 1, 2.42), at(i, 2.42), plain(hue[0] * k, hue[1] * k, hue[2] * k, { wet: 0 })); } }
  s.tube([[x0, 2.44, 0.24], [x1, 2.44, 0.24]], 0.022, DARK, 7);
}
/** The tiled eave over a ground floor, m from x to x; under it hang lanterns, `at` these x */
function eave(s: Shape, x0: number, x1: number, lamps: readonly number[], size: number): void {
  const Y = 3.42, y = 2.92, Z = 1.25, n = Math.round((x1 - x0) / 0.24); s.quad([x0, y, Z], [x1, y, Z], [x1, Y, 0.1], [x0, Y, 0.1], TILE); s.quad([x1, y - 0.05, Z], [x0, y - 0.05, Z], [x0, Y - 0.05, 0.1], [x1, Y - 0.05, 0.1], DARK);
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; s.tube([[x, Y + 0.02, 0.1], [x, (Y + y) / 2 - 0.01, (Z + 0.1) / 2], [x, y + 0.03, Z + 0.02]], 0.042, TILE, 6, true); }
  s.box([x0 - 0.05, y - 0.1, Z - 0.04], [x1 + 0.05, y - 0.01, Z + 0.03], LACQUER, { bevel: 0.012 }); s.box([x0, 2.62, 0.14], [x1, 2.86, 0.4], LACQUER, { bevel: 0.015 }); for (let x = x0 + 0.1; x < x1; x += 0.9) s.box([x - 0.035, y - 0.08, 0.3], [x + 0.035, y, Z - 0.03], DARK, { skip: 'z' });
  for (const [i, x] of lamps.entries()) s.at([x, y - size * 2.45 - 0.08, Z - 0.2], 0, () => lantern(s, { size, colour: i % 3 === 1 ? ROSE : AMBER }));
}
/** a gaming house's ground floor, `wide` m, its left end at the origin */
function games(s: Shape, wide: number, seed: number): void {
  const n = 3, bay = (wide - 0.16) / n, door = seed % n, post = (x: number): void => { s.box([x - 0.08, 0, 0.14], [x + 0.08, 2.7, 0.34], LACQUER, { bevel: 0.015 }); s.box([x - 0.12, 0, 0.1], [x + 0.12, 0.2, 0.38], STONE, { bevel: 0.02 }); };
  for (let i = 0; i <= n; i++) post(0.08 + i * bay); s.box([0, 0, 0.02], [wide, 0.16, 0.44], STONE, { bevel: 0.02, skip: 'z' });
  for (let i = 0; i < n; i++) { const a = 0.17 + i * bay, b = a + bay - 0.18; if (i === door) { curtain(s, a, b, seed % 2 ? [0.17, 0.018, 0.02] : [0.02, 0.07, 0.085]); continue; }
    s.box([a, 0.16, 0.12], [b, 0.86, 0.26], DARK, { skip: 'z' }); for (const k of [0, 1]) { const u = a + 0.07 + k * ((b - a) / 2), v = u + (b - a) / 2 - 0.14; s.box([u, 0.26, 0.26], [v, 0.76, 0.275], LACQUER, { bevel: 0.006, skip: 'z' }); } lattice(s, a, b, 0.88, 2.58, seed + i); }
  eave(s, -0.06, wide + 0.06, [0.6 + seed * 0.13, wide / 2 + 0.2, wide - 0.7], 0.21);
  // (what comes through the paper lies on the paving before it)
  s.lamp({ at: [wide / 2, 1.7, 0.9], colour: [1, 0.6, 0.27], power: 14, reach: 6, kind: 'lamp' });
}
/** her house: between two wide paper windows the red door with gold studs, a step, and a deeper eave */
function hers(s: Shape): void {
  const wide = HER[1] - HER[0], d = RED - HER[0], RED_DOOR = plain(0.36, 0.022, 0.016, { wet: 0.7, grime: 0.15 });
  s.box([0, 0, 0.02], [wide, 0.16, 0.46], STONE, { bevel: 0.02, skip: 'z' }); s.box([d - 1.25, 0, 0.3], [d + 1.25, 0.16, 1.05], STONE, { bevel: 0.025 });
  for (const x of [0.1, d - 1.02, d + 1.02, wide - 0.1]) { s.tube([[x, 0.16, 0.3], [x, 2.7, 0.3]], 0.115, LACQUER, 12); s.tube([[x, 0.1, 0.3], [x, 0.32, 0.3]], 0.16, STONE, 12, true); }
  for (const [a, b, k] of [[0.24, d - 1.16, 1], [d + 1.16, wide - 0.24, 2]] as const) { s.box([a, 0.16, 0.12], [b, 0.8, 0.26], DARK, { skip: 'z' }); s.box([a + 0.1, 0.25, 0.26], [b - 0.1, 0.71, 0.275], LACQUER, { bevel: 0.006, skip: 'z' }); lattice(s, a, b, 0.82, 2.58, k); }
  for (const k of [-1, 1]) { const x0 = Math.min(d, d + k * 0.86), x1 = Math.max(d, d + k * 0.86); s.box([x0 + 0.008, 0.18, 0.1], [x1 - 0.008, 2.52, 0.2], RED_DOOR, { bevel: 0.012 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) ball(s, [x0 + 0.14 + i * 0.19, 0.42 + j * 0.37, 0.2], 0.026, GOLD, 7, 0.6); s.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * Math.PI * 2; return [d + k * 0.13 + 0.06 * Math.sin(a), 1.27 + 0.075 * Math.cos(a), 0.235]; }), 0.011, GOLD, 6); }
  s.box([d - 0.98, 2.52, 0.08], [d + 0.98, 2.64, 0.3], LACQUER, { bevel: 0.015 }); eave(s, -0.1, wide + 0.1, [0.7, d - 1.35, d + 1.35, wide - 0.7], 0.25); s.box([d - 0.9, 3.0, 1.18], [d + 0.9, 3.09, 1.32], GOLD, { bevel: 0.01 });
  s.lamp({ at: [d, 2, 1.3], colour: [1, 0.5, 0.22], power: 20, reach: 7, kind: 'lamp' });
}
const BARS = 11, barAt = (i: number): number => -GATE.open + 0.12 + (i * (2 * GATE.open - 0.24)) / (BARS - 1);
/** The gate itself as it stands when it is down, its foot at 0 and seen from the street, +z: for a story that shuts it (GATE.at, GATE.turn) */
export function bars(s: Shape): void {
  const { open: O, high: H } = GATE; for (let i = 0; i < BARS; i++) { const x = barAt(i); s.tube([[x, 0.07, 0.02], [x, H + 0.18, 0.02]], 0.032, IRON, 9); s.tube([[x, 0.08, 0.02], [x, 0.0, 0.02]], 0.02, IRON, 6); } for (const y of [0.35, 1.25, 2.1]) s.box([-O, y - 0.035, -0.01], [O, y + 0.035, 0.05], IRON);
}
/** Across the head of the stair a wall with a gate of bars in it, wound up; beside it the post its handle belongs in. Seen from the street, +z */
function winding(s: Shape): void {
  const { open: O, high: H } = GATE, WALL: Paint = { scan: 'plaster-mossy', tint: [0.5, 0.42, 0.35], grime: 0.8 };
  for (const [a, b] of [[-1.75, -O], [O, 2.35]] as const) s.box([a, 0, -0.2], [b, 3.3, 0.2], WALL, { bevel: 0.02 }); s.box([-O, H + 0.2, -0.2], [O, 3.3, 0.2], WALL, { skip: 'xX' }); s.box([-1.9, 3.3, -0.4], [2.5, 3.44, 0.4], TILE, { bevel: 0.03 }); for (let x = -1.85; x < 2.5; x += 0.24) s.tube([[x, 3.45, -0.38], [x, 3.52, 0], [x, 3.45, 0.38]], 0.04, TILE, 6, true);
  for (const x of [-O - 0.06, O + 0.06]) s.box([x - 0.07, 0, 0.12], [x + 0.07, H + 0.3, 0.27], IRON, { bevel: 0.012 });
  // (it is wound up: only the points of the bars look out of the wall. Whoever lets it down puts the whole gate there, `bars`)
  for (let i = 0; i < BARS; i++) { const x = barAt(i); s.tube([[x, H - 0.05, 0.02], [x, H + 0.3, 0.02]], 0.032, IRON, 9); s.tube([[x, H - 0.05, 0.02], [x, H - 0.13, 0.02]], 0.02, IRON, 6); }
  s.box([O + 0.38, 0.75, 0.2], [O + 0.92, 1.4, 0.36], IRON, { bevel: 0.025 }); s.box([O + 0.61, 1.04, 0.36], [O + 0.69, 1.12, 0.363], plain(0.004, 0.004, 0.004)); s.tube([[O + 0.65, 1.4, 0.28], [O + 0.65, 2.75, 0.28], [O - 0.2, 2.8, 0.24]], 0.026, IRON, 7);
  s.at([-1.5, 2.15, 0.5], 0, () => lantern(s, { size: 0.2, colour: AMBER })); s.tube([[-1.5, 2.62, 0.2], [-1.5, 2.66, 0.5]], 0.014, IRON, 5); s.lamp({ at: [0, 2.2, 1.4], colour: [1, 0.6, 0.3], power: 12, reach: 6, kind: 'lamp' });
}
/** a cord of small lanterns from one eave to the other, sagging; they only glow, the houses light the street */
function string(s: Shape, a: V3, b: V3, many: number, k0: number): void {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.55 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; s.tube(Array.from({ length: 15 }, (_, i) => at(i / 14)), 0.009, CORD, 4);
  const had = s.lamps.length; for (let i = 0; i < many; i++) { const p = at((i + 1) / (many + 1)); s.at([p[0], p[1] - 0.26, p[2]], 0, () => lantern(s, { size: 0.115, colour: (i + k0) % 3 === 0 ? ROSE : AMBER })); } s.lamps.length = had;
}
/** a lantern on every landing of the long stair down to the quay: nothing else lights it */
function stair(s: Shape): void { for (const [x, y, z] of LANDINGS) { s.tube([[x, y + 2.5, z], [x, y + 4.4, z]], 0.012, CORD, 5); s.at([x, y + 2, z], 0, () => lantern(s, { size: 0.19, colour: AMBER })); s.lamp({ at: [x, y + 2.1, z], colour: [1, 0.58, 0.27], power: 12, reach: 6.5, kind: 'lamp' }); } }
/** an old lamp on a wooden mast: two on the lane at the stair's foot, one on the way from the houses to the gate */
function masts(s: Shape): void {
  for (const [x, y, z, turn] of MASTS) s.at([x, y, z], turn, () => {
    s.tube([[0, 0, 0], [0.02, 1.9, 0], [0, 3.7, 0.01]], 0.07, DARK, 9); s.box([-0.17, 0, -0.17], [0.17, 0.24, 0.17], STONE, { bevel: 0.03 }); s.tube([[0, 3.3, 0], [0, 3.55, 0.35], [0, 3.48, 0.8]], 0.024, IRON, 6);
    s.at([0, 3.28, 0.8], 0, () => lantern(s, { size: 0.2, colour: AMBER })); s.lamp({ at: [0, 2.95, 0.8], colour: [1, 0.58, 0.27], power: 30, reach: 12, kind: 'lamp' });
  });
}
/** hands the street kit's block all that is ours */
export function byHand(b: Block): void {
  const s = b.walls; HOUSES.forEach(([a, z], i) => { const [x, q] = on(a, ROW); s.at([x, ROAD, q], NORTHWARD, () => games(s, a - z, 5 + i * 2)); });
  { const [x, z] = on(HER[0], HERS); s.at([x, ROAD, z], SOUTHWARD, () => hers(s)); } s.at([GATE.at[0], ROAD, GATE.at[1]], GATE.turn, () => winding(s));
  stair(s); masts(s);
  for (const y of DECKS) rail(s, OPEN_END.map(([x, z]): V3 => [x, y, z]), { high: 1.1, paint: { scan: 'metal-flaking', tint: [0.16, 0.24, 0.2], grime: 0.6, wet: 0.4 }, every: 1.55 });
  for (const [i, [l, k]] of ([[-4.3, -3.6], [-1.6, -0.6], [1.5, 2.1], [4.9, 2.3]] as const).entries()) { const p = on(l, ROW - 1.2), q = on(k, HERS + 1.3); string(s, [p[0], ROAD + 3.35, p[1]], [q[0], ROAD + 3.5, q[1]], 8, i); }
}
/** worn flags of stone, warm, over dark joints: all of the terrace, the strip before her house, and the way to the stair */
export function paving(wet: Shape): void {
  const r = dice(29), y = ROAD + 0.03, cell = 0.82, lay = (l0: number, l1: number, w0: number, w1: number): void => {
    const at = (l: number, w: number, h: number): V3 => { const [x, z] = on(l, w); return [x, h, z]; }; wet.quad(at(l0, w1, y - 0.012), at(l1, w1, y - 0.012), at(l1, w0, y - 0.012), at(l0, w0, y - 0.012), plain(0.012, 0.01, 0.009, { wet: 0.5 }));
    let row = 0; for (let w = w0; w < w1 - 0.05; w += cell, row++) for (let l = l0 - (row % 2) * cell * 0.6; l < l1 - 0.02; l += cell * 1.35) { const a = Math.max(l0, l) + 0.006, b = Math.min(l1, l + cell * 1.35) - 0.006, d = Math.min(w1, w + cell) - 0.006; if (b - a < 0.05) continue; const k = 0.78 + r() * 0.42; wet.quad(at(a, d, y), at(b, d, y), at(b, w + 0.006, y), at(a, w + 0.006, y), { scan: 'paving-granite', tint: [1.7 * k, 1.24 * k, 0.88 * k], wet: 0.12 + r() * 0.2, grime: 0.4 + r() * 0.4 }, { u0: r() * 4, v0: r() * 4 }); }
  };
  lay(-LONG, LONG, -4.6, ROW + 0.1); lay(HER[0] - 0.1, LONG - 0.1, HERS - 0.05, -4.6); lane(wet);
}
/** The ground at the foot of the stair, as far as Riverside's yard: the same big worn stones, 3 cm over the city's slab and the earth beside it, which lie in one plane */
function lane(wet: Shape): void {
  const r = dice(31), y = QUAY + 0.03, deep = 1.05, long = 1.45; for (let z = LANE.z0, i = 0; z < LANE.z1 - 0.05; z += deep, i++) {
    const z1 = Math.min(LANE.z1, z + deep), [w0, e0] = lies(z), [w1, e1] = lies(z1), n = Math.max(1, Math.round((e0 - w0) / long)); wet.quad([w1, y - 0.012, z1], [e1, y - 0.012, z1], [e0, y - 0.012, z], [w0, y - 0.012, z], plain(0.012, 0.01, 0.009, { wet: 0.5 }));
    for (let k = 0; k < n; k++) { const at = (j: number, w: number, e: number): number => w + ((e - w) * Math.min(n, Math.max(0, j + (i % 2 && j > 0 && j < n ? 0.5 : 0)))) / n, t = 0.7 + r() * 0.5; if (at(k, w0, e0) >= at(k + 1, w0, e0) - 0.05) continue;
      wet.quad([at(k, w1, e1) + 0.012, y, z1 - 0.012], [at(k + 1, w1, e1), y, z1 - 0.012], [at(k + 1, w0, e0), y, z], [at(k, w0, e0) + 0.012, y, z], { scan: 'paving-granite', tint: [2.05 * t, 1.66 * t, 1.26 * t], wet: r() < 0.12 ? 0.85 : 0.1 + r() * 0.22, grime: 0.45 + r() * 0.4 }, { u0: r() * 4, v0: r() * 4 }); }
  }
}
