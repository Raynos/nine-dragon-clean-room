// The ledge north of the hollow, under the open sky: a court where incense dries in red fans, the way round the rock, and the shelf before the candle makers' arcade.
// In the hollow's own metres (where.ts); s runs below zero here. The arcade itself is in arcade.ts.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { P, type Paint, type Shape, type V3 } from '../../look/hall/paints';
import { rail } from '../../look/parts/parts';
import { LOFT } from './loft';
import { lantern, votives } from './paper';
import { fringe } from './round';
import { LEDGE, OVER, edge } from './where';

const STONE: Paint = { scan: 'concrete-cast', tint: [0.72, 0.68, 0.6], grime: 0.7, wet: 0 }, BLACK: Paint = { scan: 'plain', tint: [0.035, 0.032, 0.03], wet: 0 }, BAMBOO: Paint = { scan: 'plain', tint: [0.36, 0.23, 0.09], wet: 0.1 }, PASTE: Paint = { scan: 'plain', tint: [0.46, 0.27, 0.08], wet: 0 }, WARM = [1, 0.66, 0.34] as const;
const REDS: readonly Paint[] = [[0.5, 0.025, 0.03], [0.62, 0.05, 0.03], [0.5, 0.02, 0.09], [0.66, 0.24, 0.02]].map(([r, g, b]) => ({ scan: 'plain', tint: [r!, g!, b!], wet: 0 })), CLOTHS: readonly Paint[] = [[0.42, 0.03, 0.025], [0.5, 0.25, 0.04], [0.05, 0.2, 0.19], [0.42, 0.03, 0.025], [0.36, 0.05, 0.1]].map(([r, g, b]) => ({ scan: 'plain', tint: [r!, g!, b!], wet: 0 }));
/** the rock that stands out into the ledge (land.low W.0): its three sides */
const ROCK = { q: -0.21, north: -11, south: -6.62, high: 16, /** it doesn't lie square to the hollow (measured in the city; degrees) */ turn: 2.87 } as const;
/** how far the floor reaches to the rock at s */
const back = (s: number): number => (s > ROCK.south ? -11.4 : s > ROCK.north - 0.1 ? ROCK.q + 0.05 : s > -13.4 ? -4.6 : -0.22);

/** A bundle of incense sticks stood up to dry: tied at the foot, the red sticks spread into a round fan, their pasted ends outward */
function fan(s: Shape, q: number, z: number, big: number, k: number): void {
  const r = (n: number): number => hash2(k + 2100, n), red = REDS[Math.floor(r(0) * 4)]!, n = 84, w = 0.0085;
  s.at([q, 0.03, z], r(1) * 360, () => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (r(i + 2) - 0.5) * 0.1, out = [0.47, 0.36, 0.2][i % 3]! * big * (0.96 + r(i + 60) * 0.08), up = [0.27, 0.38, 0.46][i % 3]! * big, c = Math.cos(a), d = Math.sin(a), at = (t: number, side: number): V3 => [c * (0.03 + (out - 0.03) * t) - d * w * side, up * t ** 0.8, d * (0.03 + (out - 0.03) * t) + c * w * side];
      for (const [t0, t1, paint] of [[0, 0.62, red], [0.62, 1, PASTE]] as const) { s.quad(at(t0, 1), at(t0, -1), at(t1, -1), at(t1, 1), paint); s.quad(at(t0, -1), at(t0, 1), at(t1, 1), at(t1, -1), paint); }
    }
    s.tube([[0, 0.05, 0], [0, 0.085, 0]], 0.055, PASTE, 8, true);
  });
}
/** where they stand: along the rock on two sides of the court, and out on the shelf by the rail; middle, half its width and length. The rest of the court stays free: a story is played there */
const BEDS = [[-9.5, -2.6, 1.35, 2.6], [-5.5, -4.95, 1.9, 0.75], [5.05, -16.2, 0.8, 3.1], [4.35, -23.2, 0.75, 2.5]] as const;
function fans(s: Shape): void {
  let k = 0; for (const [q, z, hq, hz] of BEDS) { const cols = Math.max(1, Math.round(hq / 0.43)), rows = Math.round((hz * 2) / 0.84); for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++, k++) {
    if (hash2(k, 2150) < 0.1) continue; fan(s, q - hq + ((j + 0.5) * 2 * hq) / cols + (hash2(k, 2151) - 0.5) * 0.12 + (i % 2 ? 0.1 : -0.1), z - hz + ((i + 0.5) * 2 * hz) / rows + (hash2(k, 2152) - 0.5) * 0.14, 0.95 + hash2(k, 2153) * 0.16, k);
  } }
}
const MOSS: Paint = { scan: 'plain', tint: [0.085, 0.1, 0.04], grime: 0.6, wet: 0.05 };
/** flags like the hollow's, but rained on and swept: no ash here, moss in the joints by the rock */
function floor(s: Shape): void {
  for (let i = 0, z = LEDGE[0]; z < LEDGE[1]; i++, z += 0.92) {
    const mid = z + 0.46, a = back(mid), b = Math.min(edge(z), edge(z + 0.92)); s.quad([a, 0.008, z + 0.92], [b, 0.008, z + 0.92], [b, 0.008, z], [a, 0.008, z], BLACK); s.quad([edge(z + 0.92) - 0.35, 0.011, z + 0.92], [edge(z + 0.92) + 0.4, 0.011, z + 0.92], [edge(z) + 0.4, 0.011, z], [edge(z) - 0.35, 0.011, z], STONE);
    for (let q = a - (i % 2) * 0.62, k = 0; q < b - 0.4; k++, q += 1.24) { const x = Math.max(a, q + 0.012), X = Math.min(b - 0.3, q + 1.228), v = 0.5 + hash2(i + 400, k) * 0.2, moss = hash2(i + 401, k) < 0.3 * Math.max(0, 1 - (q - a) / 3) + 0.05 ? 0.3 : 0; /* (it fills the joint before such a slab and only tinges the slab: whole green ones lay there like a chessboard) */ if (moss && X - x > 0.5) s.quad([x + 0.06, 0.03, z + 0.05], [X - 0.1, 0.03, z + 0.035], [X - 0.04, 0.03, z - 0.03], [x + 0.02, 0.03, z - 0.045], MOSS); if (X - x > 0.08) s.box([x, 0.003, z + 0.012], [X, 0.021 + hash2(i + 402, k) * 0.011, z + 0.908], { scan: 'paving-granite', tint: [v * (1.12 - moss * 0.35), v * (1.04 - moss * 0.08), v * (0.9 - moss * 0.35)], grime: 0.5, wet: 0.12 }, { bevel: 0.007, skip: 'y' }); }
  }
}
/** The rock's sides are masonry up to twice his height; over the way hang long dyed cloths, and at its foot whoever passes has left a paper and a light */
function rock(s: Shape): void {
  const { q, north, south, turn } = ROCK, len = south - north, /** dressed stones close a corner: `x` along the wall */ post = (x: number, seed: number): void => { for (let y = 0, k = 0; y < 3.6; y += 0.62, k++) { const w = k % 2 ? 0.03 : 0, v = 0.5 + hash2(k + seed, 2206) * 0.12; s.box([x - 0.17 - w, y + 0.008, -0.32 - w], [x + 0.17 + w, Math.min(3.74, y + 0.612), 0.17], { scan: 'concrete-cast', tint: [v * 1.1, v, v * 0.86], grime: 0.8, wet: 0.1 }, { bevel: 0.03 }); } };
  const courses = (from: number, to: number): void => { /* (the city's own rock is uneven: it must not look through the joints) */ s.quad([from, 0, 0.078], [to, 0, 0.078], [to, 3.7, 0.078], [from, 3.7, 0.078], BLACK); let y = 0; for (let row = 0; row < 7; row++) { const h = 0.46 + hash2(row, 2200) * 0.14; for (let x = from - hash2(row, 2201) * 0.7, k = 0; x < to; k++) { const w = 0.7 + hash2(row * 40 + k, 2202) * 0.65, a = Math.max(from, x + 0.01), b = Math.min(to, x + w - 0.01), v = 0.42 + hash2(row * 40 + k, 2203) * 0.22; if (b - a > 0.06) s.box([a, y + 0.01, -0.02], [b, y + h - 0.01, 0.1 + hash2(row * 40 + k, 2204) * 0.05], { scan: 'concrete-cast', tint: [v * 1.1, v, v * 0.86], grime: 0.8, wet: 0.1 }, { bevel: 0.022, skip: 'z' }); x += w; } y += h; } s.box([from - 0.05, y, -0.02], [to + 0.05, y + 0.16, 0.26], STONE, { bevel: 0.03, skip: 'z' }); };
  s.at([q, 0, (north + south) / 2], 90 + turn, () => {
    courses(-len / 2, len / 2); post(-len / 2, 1); post(len / 2, 9); for (const [i, x] of [-1.1, 0.05, 1.05].entries()) s.at([x, 0, 0.15], 0, () => votives(s, 60 + i));
    // cloths, each at its own height; a pole holds them off the wall
    for (const [i, x] of [-1.75, -0.8, 0.1, 1.05, 1.9].entries()) { const r = (k: number): number => hash2(i + 2210, k), top = 11.5 + r(0) * 2, long = 5.4 + r(1) * 1.9, w = 0.34 + r(2) * 0.08, at = (j: number, side: number): V3 => [x + w * side * (1 - 0.06 * Math.sin(j * 1.3)), top - (long * j) / 8, 0.62 + Math.sin(j * 0.8 + i) * 0.05 * j * 0.4 + side * 0.03 * Math.sin(j + i)]; for (let j = 0; j < 8; j++) { s.quad(at(j + 1, -1), at(j + 1, 1), at(j, 1), at(j, -1), CLOTHS[i]!); s.quad(at(j + 1, 1), at(j + 1, -1), at(j, -1), at(j, 1), CLOTHS[i]!); } s.tube([[x - w - 0.12, top, 0.62], [x + w + 0.12, top, 0.62]], 0.028, BAMBOO, 6, true); for (const u of [-w, w]) s.tube([[x + u, top, 0.62], [x + u, top + 0.1, 0]], 0.012, P.iron, 4); }
    s.box([-2, 0.5, 0.1], [2, 0.56, 0.42], P.planks, { bevel: 0.012 }); for (const x of [-1.8, 0, 1.8]) s.box([x - 0.04, 0, 0.14], [x + 0.04, 0.5, 0.38], P.wood, { skip: 'yY' });
    for (let k = 0; k < 15; k++) { const x = -1.85 + k * 0.265 + (hash2(k, 2220) - 0.5) * 0.12, h = 0.07 + hash2(k, 2221) * 0.12, z = 0.2 + hash2(k, 2222) * 0.13; s.tube([[x, 0.56, z], [x, 0.56 + h, z]], 0.024, { scan: 'plain', tint: [0.42, 0.018, 0.012], wet: 0.5 }, 8, true); if (hash2(k, 2223) < 0.6) s.tube([[x, 0.565 + h, z], [x, 0.61 + h, z]], 0.01, { scan: 'plain', tint: [1, 0.72, 0.3], glow: 1, wet: 0 }, 5, true); }
    s.lamp({ at: [0, 1.0, 0.75], colour: WARM, power: 17, reach: 6.5, kind: 'lamp' });
  });
  // the side to the court, and the one to the arcade
  s.at([-5.8, 0, south + 0.27], turn, () => { courses(-5.6, 5.55); for (const [i, x] of [-3.6, -0.4, 3.1].entries()) s.at([x, 0, 0.15], 0, () => votives(s, 70 + i)); });
  s.at([-2.45, 0, north + 0.03], 180 + turn, () => courses(-2.1, 2.2));
}
/** The corner between rock and arcade: bamboo in lengths leans at a wall of tin, and on top of it, `LOFT.y` up, the incense makers dry what nobody is to
 *  step on. There is no ladder: they pull it up. Whoever leaps at the wall and holds on gets there */
function corner(s: Shape): void {
  const { y, front, back: end, north, south } = LOFT, tin: Paint = { scan: 'roof-tin', tint: [0.5, 0.6, 0.55], grime: 0.8, wet: 0.1 };
  s.box([-5.1, 0, north], [-4.55, y - 0.1, south], tin, { bevel: 0.02 }); for (let z = north; z < south - 0.05; z += 0.282) s.box([end, y - 0.08, z + 0.006], [front + hash2(Math.round(z * 100), 2235) * 0.09, y, z + 0.276], P.planks, { bevel: 0.008 }); s.box([end - 0.1, y, north], [end, y + 2.7, south], tin, { bevel: 0.02 });
  for (let k = 0; k < 26; k++) { const z = -13.1 + hash2(k, 2230) * 2.2, h = 2.4 + hash2(k, 2231) * 1.3, foot = -3.55 - hash2(k, 2232) * 0.45; s.tube([[foot, 0.02, z], [-4.48, h, z + (hash2(k, 2233) - 0.5) * 0.35]], 0.026 + hash2(k, 2234) * 0.014, BAMBOO, 6, true); }
  for (const [k, [q, z]] of ([[-5.3, -13], [-6.1, -12.95], [-6.9, -13], [-8.7, -12.9], [-8.9, -11.15], [-5.6, -11.05]] as const).entries()) s.at([0, y, 0], 0, () => fan(s, q, z, 0.95, 300 + k));
  // a lantern at its edge: whoever looks up wonders who hung it there
  s.tube([[-4.75, y, -10.85], [-4.75, y + 1.7, -10.85], [-4.3, y + 1.85, -10.85]], 0.035, BAMBOO, 6, true); s.at([-4.32, y + 1.84, -10.85], 0, () => lantern(s, 0.8)); s.lamp({ at: [-4.32, y + 1.3, -10.85], colour: WARM, power: 26, reach: 9, kind: 'lamp' });
}
/** lanterns on lines from the rock and the arcade out to poles at the rail */
const LINES = [[-0.1, -7.2, 5.4], [-0.2, -10.4, 5.1], [-0.1, -15.2, 4.9], [-0.1, -21.6, 4.8], [-0.1, -27.9, 4.7]] as const;
function lines(s: Shape): void {
  for (const [i, [q0, z, y]] of LINES.entries()) {
    const q1 = edge(z) - 0.62, at = (t: number): V3 => [q0 + (q1 - q0) * t, y - 0.7 * t - 1.4 * t * (1 - t), z + (hash2(i, 2240) - 0.5) * 0.8 * t]; s.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), 0.01, P.black, 4); const [x, top, w] = at(1); s.tube([[x, 0, w], [x, top + 0.3, w]], 0.045, BAMBOO, 7, true);
    for (const [k, t] of [0.18, 0.42, 0.66, 0.86].entries()) { const [a, b, c] = at(t); s.at([a, b, c], k * 40, () => lantern(s, hash2(i * 5 + k, 2241))); } const [a, b, c] = at(0.5); s.lamp({ at: [a, b - 0.35, c], colour: WARM, power: 36, reach: 11, kind: 'lamp' });
  }
  // two poles in the court, for it is wide
  for (const [q, z] of [[-7.75, -3.9], [5.75, -4.2]] as const) { s.tube([[q, 0, z], [q, 3.3, z], [q + 0.5, 3.45, z]], 0.04, BAMBOO, 7, true); s.at([q + 0.46, 3.44, z], 0, () => lantern(s, 0.3)); s.lamp({ at: [q + 0.46, 2.85, z], colour: WARM, power: 34, reach: 11, kind: 'lamp' }); }
}
/** Rain barrels along the built side: staves, three hoops, water nearly to the brim */
const BARRELS = [[0.32, -12.75], [0.36, -14.6], [0.3, -20.95], [0.34, -22.2], [0.3, -28.5], [-2.95, -5.62], [-0.75, -5.6]] as const;
export function barrel(s: Shape, q: number, z: number, k: number): void {
  const R = [[0.02, 0.25], [0.24, 0.3], [0.47, 0.32], [0.7, 0.3], [0.94, 0.255]] as const, n = 14, v = 0.75 + hash2(k, 2250) * 0.4, wood: Paint = { scan: 'wood-planks', tint: [0.6 * v, 0.42 * v, 0.27 * v], grime: 0.6, wet: 0.3 }, at = (i: number, j: number): V3 => { const a = (j / n) * Math.PI * 2; return [Math.cos(a) * R[i]![1], R[i]![0], Math.sin(a) * R[i]![1]]; };
  s.at([q, 0.02, z], hash2(k, 2251) * 90, () => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < n; j++) s.quad(at(i, j + 1), at(i, j), at(i + 1, j), at(i + 1, j + 1), wood); for (let j = 0; j < n; j++) { const a = at(4, j), b = at(4, j + 1), c = 0.86; s.quad([a[0] * c, 0.94, a[2] * c], [b[0] * c, 0.94, b[2] * c], b, a, wood); s.quad([a[0] * c, 0.8, a[2] * c], [b[0] * c, 0.8, b[2] * c], [b[0] * c, 0.94, b[2] * c], [a[0] * c, 0.94, a[2] * c], wood); s.quad([0, 0.83, 0], [b[0] * c, 0.83, b[2] * c], [a[0] * c, 0.83, a[2] * c], [0, 0.83, 0], { scan: 'plain', tint: [0.02, 0.028, 0.03], wet: 1 }); }
    for (const [y, r] of [[0.12, 0.279], [0.47, 0.324], [0.82, 0.284]] as const) s.tube(Array.from({ length: 15 }, (_, j): V3 => { const a = (j / 14) * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), 0.012, P.iron, 4);
  });
}
/** Old canvas over the way before each arch, in strips of two colours, patched, hanging through between its poles */
const AWNINGS = [[-20.2, -15.55], [-27.55, -22.95]] as const, OUT = 1.75;
function awnings(s: Shape): void {
  for (const [i, [a, b]] of AWNINGS.entries()) {
    const n = 12, at = (k: number, j: number): V3 => { const u = k / n, t = j / 3; return [-0.18 + (OUT + 0.18) * t, 4.05 - 0.75 * t - 0.16 * Math.sin(Math.PI * t) - 0.2 * t * Math.sin(Math.PI * ((u * 2) % 1)), a + (b - a) * u]; }, hue = (k: number): Paint => CLOTHS[(Math.floor(k / 2) % 2 ? 1 : 2 * i) % 5]!;
    for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) { const p = hash2(i * 50 + k * 4 + j, 2260) < 0.08 ? CLOTHS[4]! : hue(k), c = [at(k, j), at(k + 1, j), at(k + 1, j + 1), at(k, j + 1)] as const; s.quad(c[0], c[1], c[2], c[3], p); s.quad(c[1], c[0], c[3], c[2], p); }
    fringe(s, Array.from({ length: n + 1 }, (_, k) => at(k, 3)), 0.23, hue); for (const k of [0, 6, 12]) { const [x, y, z] = at(k, 3); s.tube([[x, 0, z], [x, y + 0.03, z]], 0.032, BAMBOO, 6, true); s.tube([[x, y, z], [-0.18, 4.05, z]], 0.02, BAMBOO, 5); }
  }
}
const post = (z: number): V3 => [edge(z) - 0.42, 0.16, z];
/** the rail goes on from the hollow's (s 0.4) to where the wall stair's landing begins; at the slab it turns out along its two sides */
export const RAILS: readonly (readonly V3[])[] = [[...[0.4, -2.8, -6, -9.2, -12.4, -15.6, -18.8, -22, -25.2, OVER.south].map(post), [OVER.far[0], 0.16, OVER.south]], [[OVER.far[1], 0.16, OVER.north], ...[OVER.north, LEDGE[0]].map(post)]];
/** the slab's stones, a worn sill in the terrace's side, and over it a beam on two posts with their lanterns: one sees from both streets that it goes on here */
function over(s: Shape): void {
  const { south, north, far } = OVER, n = 4, wide = (south - north) / n; for (let i = 0; i < n; i++) { const z = north + i * wide, t = (i + 0.5) / n, v = 0.56 + hash2(i, 2270) * 0.16, a = edge(z + wide / 2) - 0.36, b = far[1] + (far[0] - far[1]) * t + 0.12; s.box([a, -0.3, z + 0.008], [b, 0.026 + hash2(i, 2271) * 0.008, z + wide - 0.008], { scan: 'paving-granite', tint: [v * 1.1, v, v * 0.86], grime: 0.5, wet: 0.12 }, { bevel: 0.012 }); }
  const q = (edge(south) + edge(north)) / 2 - 0.42, high = 3.3; for (const z of [south + 0.12, north - 0.12]) { const p = edge(z) - 0.42; s.box([p - 0.09, 0, z - 0.09], [p + 0.09, high, z + 0.09], P.wood, { bevel: 0.015 }); }
  s.tube([[edge(south) - 0.42, high - 0.12, south + 0.5], [edge(north) - 0.42, high - 0.12, north - 0.5]], 0.075, P.wood, 8, true); s.tube([[edge(south) - 0.42, high - 0.5, south + 0.12], [edge(north) - 0.42, high - 0.5, north - 0.12]], 0.045, P.wood, 6, true);
  for (const z of [south - 0.35, north + 0.35]) s.at([edge(z) - 0.42, high - 0.52, z], 0, () => lantern(s, 0.9)); s.lamp({ at: [q + 0.1, high - 1.05, (south + north) / 2], colour: WARM, power: 15, reach: 6.5, kind: 'lamp' });
}
export function ledge(s: Shape): void { floor(s); rock(s); corner(s); fans(s); lines(s); awnings(s); for (const [k, [q, z]] of BARRELS.entries()) barrel(s, q, z, k); over(s); for (const line of RAILS) { rail(s, line, { high: 0.95, paint: P.iron, every: 1.6 }); s.sweep([[0.2, -0.5], [-0.22, -0.5], [-0.22, 0], [0.2, 0]], line, STONE); } }
export const LEDGE_SOLID: readonly Solid[] = [
  ...RAILS.flatMap((line) => line.slice(1).map(([x, y, z], i): Solid => { const [a, , c] = line[i]!, h = Math.atan2(x - a, z - c) / 2; return { x: (x + a) / 2, y: y + 0.45, z: (z + c) / 2, hx: 0.1, hy: 0.6, hz: Math.hypot(x - a, z - c) / 2, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' }; })),
  { x: 5.55, y: -0.15, z: (OVER.south + OVER.north) / 2, hx: 1.3, hy: 0.15, hz: (OVER.south - OVER.north) / 2, tone: 'floor' }, ...[OVER.south + 0.12, OVER.north - 0.12].map((z): Solid => ({ x: edge(z) - 0.42, y: 1.6, z, hx: 0.1, hy: 1.6, hz: 0.1, tone: 'wall' })),
  ...BARRELS.map(([q, z]): Solid => ({ x: q, y: 0.47, z, hx: 0.27, hy: 0.47, hz: 0.27, tone: 'wall' })),
  // the fans are knee-high: he goes round them and sees over them
  ...BEDS.map(([q, z, hq, hz]): Solid => ({ x: q, y: 0.22, z, hx: hq, hy: 0.22, hz, tone: 'wall' })), /* (no step: the bamboo is as high as what lies on it) */ { x: -4.5, y: (LOFT.y - 0.05) / 2, z: -12, hx: 0.6, hy: (LOFT.y - 0.05) / 2, hz: 1.42, tone: 'wall' }, { x: (LOFT.front + LOFT.back) / 2, y: LOFT.y - 0.15, z: -12, hx: (LOFT.front - LOFT.back) / 2, hy: 0.15, hz: 1.42, tone: 'floor' }, { x: LOFT.back - 0.05, y: LOFT.y + 1.35, z: -12, hx: 0.1, hy: 1.35, hz: 1.42, tone: 'wall' }, { x: ROCK.q + 0.32, y: 0.4, z: (ROCK.north + ROCK.south) / 2, hx: 0.2, hy: 0.4, hz: 2.05, tone: 'wall' },
];
/** the lens stays out from under the awnings, as from under the shops' */
export const LEDGE_LENS: readonly Solid[] = AWNINGS.map(([a, b]): Solid => ({ x: 0.8, y: 3.6, z: (a + b) / 2, hx: 1, hy: 0.55, hz: (b - a) / 2, tone: 'wall' }));
