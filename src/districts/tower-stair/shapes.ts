// The stair's shapes, for a worker (src/zone/city/shapes.ts). Below it is the market's: red posts, gold beams, paper lanterns. The higher one comes, the more of the tower's own pale stone
// there is. It hangs in two girders between the square and the slab the tower stands on.
import { signShape } from '../../look/doors/fronts';
import { Block } from '../../look/kit/block';
import { rail } from '../../look/parts/parts';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import type { Shapes } from '../../zone/city/shapes';
import { CORD, DARK, GOLD, IRON, JADE, PALE, RAW, RED, ROSE, SLABS, SUN, TILES, WARM, WOOD, flat, paper, paved } from '../market-parts';
import { FOOT, HIGH, KITES, LOW, MID, RAIL, RISE, RUN, STACKS, STEPS, TABLES, TEA, TERRACES, THICK, TOP, X0, X1, from, levelOf, rails, solids, type Terrace } from './plan';

function flights(s: Shape): void {
  for (let i = 0; i < 4; i++) {
    const z0 = from(i), y0 = LOW + i * RISE, up = RISE / STEPS, long = RUN / STEPS, by: Paint = { ...(i < 2 ? RAW : PALE), wet: 0.7 };
    for (let k = 0; k < STEPS; k++) { s.box([X0, y0 + up * k - 0.12, z0 + long * k], [X1, y0 + up * (k + 1), z0 + long * (k + 1) + 0.03], by, { skip: 'yZ' }); s.box([X0, y0 + up * (k + 1) - 0.03, z0 + long * k - 0.02], [X1, y0 + up * (k + 1) + 0.004, z0 + long * k + 0.02], GOLD, { skip: 'yZ' }); }
    // a band of red up its middle, as wide as two people
    for (const [a, b, p] of [[X0 - 0.16, X0, RED], [X1, X1 + 0.16, RED]] as const) for (let k = 0; k < STEPS; k += 2) s.box([a, y0 + up * k - 0.9, z0 + long * k], [b, y0 + up * (k + 2) + 0.12, z0 + long * (k + 2)], p);
  }
}
/** the two girders under it, from the square to the tower's slab, and what holds the terraces */
function girders(s: Shape): void {
  const at = (z: number): number => { let y = LOW; for (let i = 0; i < 4; i++) if (z > from(i)) y = LOW + (i + Math.min(1, (z - from(i)) / RUN)) * RISE; return y; }, a = FOOT.z0, b = TOP.z1, n = 16, p = (x: number, i: number, down: number): V3 => { const z = a + (b - a) * i / n; return [x, at(z) - down, z]; };
  for (const x of [X0 + 0.5, X1 - 0.5]) { for (let i = 0; i < n; i++) { s.tube([p(x, i, 0.75), p(x, i + 1, 0.75)], 0.2, IRON, 6); s.tube([p(x, i, 2.9), p(x, i + 1, 2.9)], 0.2, IRON, 6); s.tube([p(x, i, i % 2 ? 0.75 : 2.9), p(x, i + 1, i % 2 ? 2.9 : 0.75)], 0.11, IRON, 5); } }
  for (let i = 0; i <= n; i += 2) s.tube([p(X0 + 0.5, i, 2.9), p(X1 - 0.5, i, 2.9)], 0.12, IRON, 5);
  for (const t of Object.keys(TERRACES) as Terrace[]) { const { side, x0, x1, z0, z1 } = TERRACES[t], y = levelOf(t), far = side < 0 ? x0 + 1 : x1 - 1, inn = side < 0 ? X0 + 0.5 : X1 - 0.5; for (const z of [z0 + 1, (z0 + z1) / 2, z1 - 1]) { s.box([Math.min(far, inn), y - 0.85, z - 0.16], [Math.max(far, inn), y - THICK, z + 0.16], DARK, { skip: 'Y' }); s.tube([[far, y - 0.8, z], [inn, at(z) - 2.9 - Math.max(0, y - at(z)) * 0.2, z]], 0.16, IRON, 6); } }
}
function terraces(b: Block, wet: Shape): void {
  const s = b.walls; for (const t of Object.keys(TERRACES) as Terrace[]) { const { x0, x1, z0, z1 } = TERRACES[t], y = levelOf(t); paved(wet, x0, x1, z0, z1, y, t === 'yard' ? PALE : SLABS); s.box([x0 - 0.1, y - THICK, z0 - 0.1], [x1 + 0.1, y + 0.005, z1 + 0.1], RAW, { skip: 'Y' }); }
  // the tea house: four posts, and a roof whose edges sweep up
  const y = levelOf('tea'), mx = 56.8, mz = 92.5, w = 5.6, d = 5.3, eave = y + 2.95, N = 10; for (const x of [52, 61.6]) for (const z of [88, 97]) { s.box([x - 0.12, y, z - 0.12], [x + 0.12, eave + 0.2, z + 0.12], RED, { skip: 'yY' }); s.box([x - 0.2, y, z - 0.2], [x + 0.2, y + 0.3, z + 0.2], RAW, { bevel: 0.02, skip: 'y' }); }
  const roof = (u: number, v: number): V3 => { const far = Math.max(Math.abs(u), Math.abs(v)); return [mx + u * w, eave + 1.9 * (1 - far) ** 1.35 + 0.6 * (Math.abs(u) * Math.abs(v)) ** 3, mz + v * d]; };
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const [u, v, p, q] = [i / N * 2 - 1, k / N * 2 - 1, (i + 1) / N * 2 - 1, (k + 1) / N * 2 - 1]; s.quad(roof(u, q), roof(p, q), roof(p, v), roof(u, v), TILES); s.quad(roof(u, v), roof(p, v), roof(p, q), roof(u, q), WOOD); }
  for (const [x, z] of [[52, 88], [61.6, 88], [52, 97], [61.6, 97], [56.8, 87.4], [56.8, 97.6]] as const) paper(s, [x, eave - 0.85, z + (z < mz ? -0.4 : 0.4)], 0.52, ROSE);
  for (const [x, z] of [[54.6, 90.2], [59.4, 94.8]] as const) s.lamp({ at: [x, eave - 0.3, z], colour: WARM, power: 110, reach: 9, kind: 'lamp' });
  b.draw('stall', [TEA[0], y, TEA[1]], TEA[2], { seed: 402, wide: 3.6, trade: 'tea' }); s.at([TEA[0] - 1, y + 2.1, TEA[1]], 90, () => { const w2 = 0.7 * signShape('tea'); s.board({ id: 'tea', at: [-w2 / 2, 0, 0], wide: w2, tall: 0.7, glow: 0.06 }); });
  for (const [x, z] of TABLES) { s.tube([[x, y, z], [x, y + 0.68, z]], 0.05, IRON, 7); s.tube([[x, y + 0.68, z], [x, y + 0.73, z]], 0.4, WOOD, 16, true); s.tube([[x + 0.1, y + 0.73, z], [x + 0.1, y + 0.86, z]], 0.08, flat([0.1, 0.24, 0.16]), 10, true); for (const [dx, dz] of [[0.8, 0], [-0.8, 0.1]] as const) { s.tube([[x + dx, y, z + dz], [x + dx, y + 0.4, z + dz]], 0.035, IRON, 6); s.tube([[x + dx, y + 0.4, z + dz], [x + dx, y + 0.46, z + dz]], 0.17, RED, 12, true); } }
  // the kite maker's: his bench under a tin roof, and his kites on lines over the whole terrace
  const k = levelOf('kites'), r = dice(733); b.draw('stall', [KITES[0], k, KITES[1]], KITES[2], { seed: 417, wide: 3.4, trade: 'tailor' }); b.draw('crates', [76.9, k, 100.2], 90, { seed: 6 }); b.draw('basket', [76.6, k, 107.4], 0, { seed: 9 }); s.lamp({ at: [75.2, k + 2.7, KITES[1]], colour: WARM, power: 120, reach: 9, kind: 'lamp' });
  for (const x of [70.2, 78.4]) for (const z of [99.2, 108.3]) { s.tube([[x, k, z], [x, k + 4.5, z]], 0.06, RED, 7); s.box([x - 0.14, k, z - 0.14], [x + 0.14, k + 0.4, z + 0.14], RAW, { bevel: 0.02, skip: 'y' }); }
  const KITE: readonly V3[] = [[0.9, 0.08, 0.05], [1, 0.45, 0.06], [0.06, 0.5, 0.45], [0.95, 0.8, 0.2], [0.55, 0.1, 0.4]];
  for (const z of [100.4, 102.9, 105.4, 107.6]) { s.tube([[70.2, k + 4.35, z], [74.3, k + 4.05, z], [78.4, k + 4.35, z]], 0.012, CORD, 4); for (let i = 0; i < 5; i++) { const x = 71 + i * 1.6 + r() * 0.4, h = 0.75 + r() * 0.4, w3 = h * 0.42, top = k + 4.1, by = flat(KITE[Math.floor(r() * 5)]!), two = flat(KITE[Math.floor(r() * 5)]!), a: V3 = [x, top, z], l: V3 = [x - w3, top - h * 0.38, z + 0.05], q: V3 = [x + w3, top - h * 0.38, z + 0.05], e: V3 = [x, top - h, z]; for (const [m, n, o] of [[a, l, e], [a, e, q]] as const) { s.quad(m, n, o, o, m === a && n === l ? by : two); s.quad(o, n, m, m, m === a && n === l ? by : two); } s.tube([e, [x + 0.1, top - h - 0.35, z + 0.1], [x - 0.05, top - h - 0.75, z]], 0.014, two, 4); } }
  // the yard: what the porters have not carried up yet
  const v = levelOf('yard'); for (const [x, z, h] of STACKS) { b.draw('crates', [x, v, z], x < 55 ? 90 : 0, { seed: Math.round(x * 3 + z) }); b.draw('carton', [x + h * 0.5, v, z + h * 0.6], 20, { seed: Math.round(z) }); } b.draw('cart', [57, v, 123.2], 90, { seed: 15 }); b.draw('gas', [50.8, v, 118.4], 0, { seed: 5 });
  for (const [x, z] of [[50.6, 113], [50.6, 124], [62.5, 113]] as const) { s.tube([[x, v, z], [x, v + 4.6, z]], 0.06, RED, 7); } b.draw('lanterns', [50.6, v + 4.5, 113], 0, { seed: 81, open: true, to: [11.9, 0, 0] }); b.draw('lanterns', [50.6, v + 4.5, 124], 0, { seed: 82, open: true, to: [0, 0, -11] }); s.lamp({ at: [55.5, v + 3.4, 118.5], colour: SUN, power: 150, reach: 11, kind: 'lamp' });
}
/** a gate over the way: two red posts, two beams, and between them its board */
function gate(s: Shape, y: number, z: number, high: number, id: 'tea' | 'store', colour: V3): void {
  for (const x of [X0 + 0.3, X1 - 0.3]) { s.box([x - 0.18, y, z - 0.18], [x + 0.18, y + high, z + 0.18], RED, { skip: 'yY', bevel: 0.02 }); s.box([x - 0.28, y, z - 0.28], [x + 0.28, y + 0.5, z + 0.28], RAW, { bevel: 0.03, skip: 'y' }); paper(s, [x + (x < MID ? 0.55 : -0.55), y + high - 1.75, z - 0.1], 0.6, colour); }
  s.box([X0 - 0.5, y + high - 1, z - 0.14], [X1 + 0.5, y + high - 0.72, z + 0.14], RED, { bevel: 0.03 }); s.box([X0 - 0.8, y + high, z - 0.24], [X1 + 0.8, y + high + 0.26, z + 0.24], RED, { bevel: 0.04 }); s.box([X0 - 0.95, y + high + 0.26, z - 0.34], [X1 + 0.95, y + high + 0.36, z + 0.34], GOLD, { bevel: 0.02 });
  for (const e of [0, 180]) s.at([MID, y + high - 0.68, z], e, () => { const w = 0.62 * signShape(id); s.board({ id, at: [-w / 2, 0, 0.16], wide: w, tall: 0.62, glow: 0.05 }); }); s.lamp({ at: [MID, y + high - 1.3, z - 1], colour: WARM, power: 130, reach: 10, kind: 'lamp' });
}
export const shapes: Shapes = () => {
  const b = new Block(), s = b.walls, wet = new Shape(); paved(wet, FOOT.x0, X1, FOOT.z0, FOOT.z1, LOW, SLABS); /* (a finger lower than the letter walk, whose slab it meets) */ paved(wet, X0, TOP.east, TOP.z0, TOP.z1, HIGH - 0.02, PALE);
  s.box([FOOT.x0, LOW - 0.9, FOOT.z0 - 0.1], [X1 + 0.1, LOW, FOOT.z1], RAW, { skip: 'Y' }); s.box([X0 - 0.1, HIGH - 0.9, TOP.z0], [TOP.east - 0.7, HIGH - 0.02, TOP.z1 + 0.1], PALE, { skip: 'Y' }); for (let i = 0; i < 3; i++) { const y = LOW + (i + 1) * RISE; paved(wet, X0, X1, from(i) + RUN, from(i + 1), y, i < 1 ? SLABS : PALE); s.box([X0, y - 0.6, from(i) + RUN], [X1, y, from(i + 1)], RAW, { skip: 'Y' }); }
  flights(s); girders(s); terraces(b, wet); for (const run of rails()) rail(s, run.map(([x, y, z]): V3 => [x, y, z]), { high: RAIL, every: 1.6, paint: IRON }); gate(s, LOW, FOOT.z1 - 0.3, 4.6, 'tea', ROSE); gate(s, HIGH, TOP.z0 + 0.3, 4.4, 'store', SUN);
  // lanterns over the flights, from post to post on both sides, and in the middle a line across each landing
  const P = [FOOT.z1 - 0.3, ...[1, 2, 3].map((n) => from(n) - 0.35), TOP.z0 + 0.3], at = (n: number): number => LOW + n * RISE + 3.9; for (const x of [X0 + 0.12, X1 - 0.12]) for (let n = 1; n < 4; n++) { s.tube([[x, at(n) - 3.9, P[n]!], [x, at(n) + 0.1, P[n]!]], 0.06, RED, 7); s.lamp({ at: [x + (x < MID ? 0.6 : -0.6), at(n) - 0.9, P[n]!], colour: n % 2 ? SUN : WARM, power: 95, reach: 9, kind: 'lamp' }); }
  for (const x of [X0 + 0.12, X1 - 0.12]) for (let n = 0; n < 4; n++) b.draw('lanterns', [x, at(n) - (n ? 0 : 0.4), P[n]!], 0, { seed: 501 + n * 2 + (x > MID ? 1 : 0), open: true, to: [0, RISE - (n === 0 ? -0.4 : n === 3 ? 0.5 : 0), P[n + 1]! - P[n]!] });
  for (const [x, y, z, sd] of [[X0 + 0.5, LOW, 76.4, 3], [X1 - 0.5, LOW, 76.4, 7], [X0 + 0.45, HIGH, 135.6, 12], [70, levelOf('kites'), 98.9, 17], [62.2, levelOf('tea'), 97.2, 21]] as const) b.draw('pot', [x, y, z], 0, { seed: sd, high: 0.7 }); s.lamp({ at: [64.5, LOW + 3, 78], colour: JADE, power: 45, reach: 7, kind: 'lamp' });
  return { look: { shapes: { 'tower-stair': s }, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods, wet, lens: [] }, prints: [], lamps: s.lamps, solids: [], ground: { solids: solids() } };
};
