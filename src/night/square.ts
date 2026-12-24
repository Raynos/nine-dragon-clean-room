// The market's square in the north: three decks side by side over the gorge, under the sky, on struts against the hall's columns. One comes onto it from the great
// floor (floor.ts) between the columns, in three places. It lies open to the north; its two houses stand in the south, with a stair up to each roof, and in the
// east a tree. What stands about on it and who goes there: life.ts. City metres, as everywhere here.
import type { Solid } from '../core/place';
import type { Block } from '../look/kit/block';
import { hangSign, rail } from '../look/parts/parts';
import type { Paint, Shape, V3 } from '../look/parts/shape';
import { dice } from '../look/stand/street';
import { facade } from '../look/street/dress';
import { turned } from '../look/things/make';
import { CLOTHS, DRUM, HOUSES, KITCHEN, LANTERNS, LIONS, TREE, VIEWS, type House } from './life';
import { BELOW, STANDS } from '../districts/tower-stair/stands';
import { CORD, EDGE, edge, GOLD, IRON, paper, RAW, RED, rgb, SHAFT, solid, WOOD, X, Z, type RGB } from './parts';

/** its three decks: the middle one reaches out farthest */
export const DECKS = { west: { x0: -50, x1: -16, z0: 62 }, middle: { x0: -16, x1: 14, z0: 56 }, east: { x0: 14, x1: 60, z0: 65 } } as const;
const STONE: Paint = { scan: 'paving-slabs', tint: [1.12, 1.05, 1], wet: 0.8, grime: 0.45 }, DARK: Paint = { scan: 'paving-slabs', tint: [0.62, 0.54, 0.52], wet: 0.85, grime: 0.5 }, ROOF: Paint = { scan: 'tile-brown', tint: [0.9, 0.7, 0.58], wet: 0.4, grime: 0.7 }, BARK: Paint = { scan: 'wood-dark', tint: [0.75, 0.62, 0.5], wet: 0.2, grime: 0.6 };
const WARM: RGB = [1, 0.66, 0.34], ROSE: RGB = [1, 0.2, 0.06], JADE: RGB = [0.05, 0.85, 0.5], SUN: RGB = [1, 0.5, 0.08], south = EDGE.north;
/** poles with a string of lanterns from one to the next. None is higher than 5.4 m: over the middle deck the cable cars come in */
const POLES: readonly (readonly (readonly [number, number])[])[] = [[[-49, 75.5], [-37.5, 65.4], [-17, 66.4], [-6, 66.2], [5.9, 66.2], [17, 67], [31, 66.4]], [[-31.6, 75.6], [-17, 76.4], [-6, 76.2], [4.6, 76.2], [16.6, 77.4]], [[32.6, 76], [49.4, 75], [58.6, 66]]];

/** steps from their foot up to so high, so wide, and the slope he goes up on. They lead along z, north to south */
function flight(s: Shape, x: number, z0: number, z1: number, high: number, wide: number): Solid[] {
  const n = Math.round(high / 0.19), w = wide / 2, long = z1 - z0, step = long / n;
  for (let i = 1; i <= n; i++) s.box([X(x) - w, i > 2 ? high * i / n - 0.3 : 0, Z(z0) + step * (i - 1)], [X(x) + w, high * i / n, Z(z0) + step * i], RAW, { bevel: 0.01 });
  rail(s, [[X(x) - w, 0, Z(z0)], [X(x) - w, high, Z(z1)]], { high: 1.05, every: 1.2, paint: IRON });
  const pitch = -Math.atan2(high, long), t = 0.1, down = t / Math.cos(pitch);
  return [{ tone: 'floor', x: X(x), y: high / 2 - down, z: Z((z0 + z1) / 2), hx: w, hy: t, hz: Math.hypot(high, long) / 2, rot: { x: Math.sin(pitch / 2), y: 0, z: 0, w: Math.cos(pitch / 2) } },
    ...Array.from({ length: 6 }, (_, i) => solid(x - w - 0.05, x - w + 0.05, high * i / 6, high * (i + 1) / 6 + 1.05, z0 + long * i / 6, z0 + long * (i + 1) / 6))];
}
/** A house at the southern railing: shops below, over them a roof with a railing where one sits, and on it a pavilion */
function house(b: Block, h: House, feet: Solid[], shade: Solid[]): void {
  const s = b.walls, { x0, x1, z0, z1, high, stair, sign } = h, on = high + 0.1;
  facade(b, { left: [X(x1), Z(z0)], right: [X(x0), Z(z0)], from: 0, top: high, seed: h.seed, reach: 0.4, bare: true });
  for (const [a, c] of [[x0, x0 + 0.2], [x1 - 0.2, x1]] as const) s.box([X(a), 0, Z(z0)], [X(c), high, Z(z1)], RAW, { skip: 'yY' }); s.box([X(x0), 0, Z(z1 - 0.2)], [X(x1), high, Z(z1)], RAW, { skip: 'yY' });
  s.box([X(x0) - 0.15, high - 0.16, Z(z0) - 0.35], [X(x1) + 0.15, on, Z(z1) + 0.1], ROOF, { bevel: 0.03 });
  const body = solid(x0, x1, 0, on, z0, south - 0.15, 'floor'); feet.push(body); shade.push(body);
  // the stair at its side, and the landing from which one steps onto the roof
  const sx = stair === 'west' ? x0 - 0.95 : x1 + 0.95, top = z1 - 1.8; feet.push(...flight(s, sx, top - 6, top, on, 1.7));
  s.box([X(sx) - 0.85, on - 0.2, Z(top)], [X(sx) + 0.85, on, Z(z1)], RAW); feet.push(solid(sx - 0.85, sx + 0.85, 0, on, top, south - 0.15, 'floor')); s.box([X(sx) - 0.8, 0, Z(top) + 0.05], [X(sx) + 0.8, on - 0.2, Z(z1)], SHAFT, { skip: 'yY' });
  // its railing, open where the landing is
  const out = stair === 'west' ? sx - 0.85 : sx + 0.85, inn = stair === 'west' ? x0 : x1, far = stair === 'west' ? x1 : x0;
  for (const line of [[[inn, top], [inn, z0], [far, z0], [far, z1], [out, z1], [out, top]]] as const) { rail(s, line.map(([x, z]): V3 => [X(x), on, Z(z)]), { high: 1.05, every: 1.4, paint: IRON }); for (let i = 1; i < line.length; i++) { const [a, c] = line[i - 1]!, [d, e] = line[i]!; feet.push(solid(Math.min(a, d) - 0.06, Math.max(a, d) + 0.06, on, on + 1.05, Math.min(c, e) - 0.06, Math.max(c, e) + 0.06)); } }
  // the pavilion: four red posts, and a roof whose edges sweep up
  const mid = (x0 + x1) / 2, deep = (z0 + z1) / 2, w = 2.7, d = 1.9, eave = on + 2.7;
  for (const a of [-1, 1]) for (const c of [-1, 1]) { s.box([X(mid) + a * w - 0.08, on, Z(deep) + c * d - 0.08], [X(mid) + a * w + 0.08, eave, Z(deep) + c * d + 0.08], RED, { skip: 'yY' }); feet.push(solid(mid + a * w - 0.1, mid + a * w + 0.1, on, eave, deep + c * d - 0.1, deep + c * d + 0.1)); }
  const at = (u: number, v: number): V3 => { const far2 = Math.max(Math.abs(u), Math.abs(v)); return [X(mid) + u * (w + 0.8), eave + 1.25 * (1 - far2) ** 1.4 + 0.4 * (Math.abs(u) * Math.abs(v)) ** 3, Z(deep) + v * (d + 0.8)]; }, N = 10;
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const [u, v, p, q] = [i / N * 2 - 1, k / N * 2 - 1, (i + 1) / N * 2 - 1, (k + 1) / N * 2 - 1]; s.quad(at(u, q), at(p, q), at(p, v), at(u, v), { scan: 'roof-tiles', tint: h.tiles, wet: 0.5, grime: 0.5 }); s.quad(at(u, v), at(p, v), at(p, q), at(u, q), WOOD); }
  for (const e of [-1, 1]) paper(s, [X(mid) + e * w, eave - 0.75, Z(deep) - d - 0.5], 0.5, ROSE); s.lamp({ at: [X(mid), eave - 0.4, Z(deep)], colour: rgb(WARM), power: 120, reach: 9, kind: 'lamp' });
  s.at([X(mid), high + 0.35, Z(z0) - 0.3], 180, () => { hangSign(s, sign, { size: 1.1, colour: rgb(h.light), edge: rgb(ROSE), power: 60, off: 0.7, turn: 0 }); });
}
/** the old tree in its ring of stone, with a bench round it and paper wishes on red cords */
function tree(b: Block, feet: Solid[]): void {
  const s = b.walls, g = b.leaves, { x, z, r: ring, high } = TREE, r = dice(2273), cx = X(x), cz = Z(z);
  turned(s, [cx, 0, cz], [[ring, 0], [ring, 0.46], [ring - 0.5, 0.46], [ring - 0.5, 0.4], [0, 0.4]], RAW, 20, { paints: [RAW, GOLD, RAW, { scan: 'rock-dark', tint: [0.4, 0.3, 0.2], wet: 0.2 }] });
  for (const [hx, hz] of [[ring, ring * 0.41], [ring * 0.76, ring * 0.76], [ring * 0.41, ring]] as const) feet.push(solid(x - hx, x + hx, 0, 0.46, z - hz, z + hz)); feet.push(solid(x - 0.45, x + 0.45, 0, 4, z - 0.45, z + 0.45));
  const fork: V3 = [cx + 0.25, 3, cz - 0.1]; for (const [dx, dz, w] of [[0, 0, 0.42], [0.24, 0.2, 0.2], [-0.26, 0.12, 0.18], [0.05, -0.28, 0.2]] as const) s.tube([[cx + dx * 2.4, 0.3, cz + dz * 2.4], [cx + dx, 1.2, cz + dz], fork], w, BARK, 9);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, far = i < 1 ? 0.4 : 1.7 + (i % 3) * 0.75, up = high - 1.6 - (i % 4) * 0.75 + (i < 1 ? 0.6 : 0), tip: V3 = [cx + Math.cos(a) * far, up, cz + Math.sin(a) * far];
    s.tube([fork, [(fork[0] + tip[0]) / 2 + Math.cos(a) * 0.3, fork[1] + (up - fork[1]) * 0.4, (fork[2] + tip[2]) / 2 + Math.sin(a) * 0.3], tip], 0.13, BARK, 6);
    for (let k = 0; k < 90; k++) { const t = r() * Math.PI * 2, h = r() * 1.7 - 0.6, d = Math.sqrt(Math.max(0, 1 - (h / 1.15) ** 2)) * (0.75 + r() * 0.75), m = 0.7 + r() * 0.5 + Math.max(0, h) * 0.2; g.leaf({ at: [tip[0] + Math.cos(t) * d, tip[1] + h * 0.8, tip[2] + Math.sin(t) * d], long: 0.42 + r() * 0.34, kind: r() < 0.1 ? 'young' : 'small', near: 0, yaw: t + (r() - 0.5), rise: r() * 0.7 - 0.2, droop: 0.4 + r() * 0.6, roll: r() - 0.5, fold: 0.25, tint: [0.85 * m, m, 0.7 * m], open: 1, sway: 0.7, beat: r() }); }
    if (i % 2) { const y = 2.5 + (i % 4) * 0.35; s.tube([[tip[0], up, tip[2]], [tip[0], y + 0.5, tip[2]]], 0.01, CORD, 3); paper(s, [tip[0], y, tip[2]], 0.55, i % 4 === 1 ? ROSE : SUN); } else for (let k = 0; k < 4; k++) { const wx = tip[0] + (r() - 0.5) * 1.4, wz = tip[2] + (r() - 0.5) * 1.4, y = 2.5 + r() * 0.7; s.box([wx - 0.045, y, wz - 0.004], [wx + 0.045, y + 0.42, wz + 0.004], RED); s.tube([[wx, y + 0.4, wz], [wx, up - 0.3, wz]], 0.005, RED, 3); }
  }
  s.lamp({ at: [cx, 2.4, cz - 1.6], colour: rgb(WARM), power: 150, reach: 11, kind: 'lamp' });
}

const flat = (r: number, g: number, bl: number, glow = 0): Paint => ({ scan: 'plain', tint: [r, g, bl], wet: 0.25, ...(glow && { glow }) }), BLOOD = flat(0.3, 0.03, 0.025), BRASS = flat(0.8, 0.46, 0.12), CREAM = flat(0.74, 0.6, 0.4), TIN: Paint = { scan: 'metal-sheet', tint: [0.6, 0.6, 0.6], wet: 0.6, grime: 0.8 }, BRICK: Paint = { scan: 'tile-brown', tint: [0.75, 0.42, 0.3], wet: 0.4, grime: 0.8 };
/** what one walks towards: the ring of the lions, the kitchen, the view with its benches and glasses. It lies flat or stands no higher than 3 m */
function sights(b: Block, feet: Solid[]): void {
  const s = b.walls, disc = (r0: number, r1: number, y: number, p: Paint): void => { const n = 48; for (let i = 0; i < n; i++) { const at = (k: number, r: number): V3 => { const a = k / n * Math.PI * 2; return [X(LIONS.x) + Math.sin(a) * r, y, Z(LIONS.z) + Math.cos(a) * r]; }; s.quad(at(i, r1), at(i + 1, r1), at(i + 1, r0), at(i, r0), p); } };
  // the ring is painted on the stone: red, a rim of gold, a wheel in the middle
  disc(0, LIONS.ring, 0.02, BLOOD); disc(LIONS.ring - 0.24, LIONS.ring - 0.12, 0.026, BRASS); disc(1.2, 1.28, 0.026, BRASS); disc(0.34, 0.9, 0.026, CREAM); disc(0.42, 0.82, 0.032, BLOOD);
  turned(s, [X(DRUM.x), 0.34, Z(DRUM.z)], [[0.3, 0], [0.4, 0.16], [0.4, 0.3], [0.32, 0.46], [0.3, 0.47], [0, 0.47]], RED, 16, { paints: [RED, RED, RED, BRASS, CREAM] }); for (const [dx, dz] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]] as const) s.tube([[X(DRUM.x) + dx * 1.3, 0, Z(DRUM.z) + dz * 1.3], [X(DRUM.x) + dx, 0.42, Z(DRUM.z) + dz]], 0.025, WOOD, 5); feet.push(solid(DRUM.x - 0.38, DRUM.x + 0.38, 0, 0.82, DRUM.z - 0.38, DRUM.z + 0.38));
  // the stove: brick, three pans over their fires, a tower of steamers at its end, a hood of tin on four posts and a string of lamps under it
  const { x, z, hx, hz } = KITCHEN; s.box([X(x - hx), 0, Z(z - hz)], [X(x + hx), 0.86, Z(z + hz)], BRICK, { bevel: 0.02, skip: 'y' }); s.box([X(x - hx) - 0.05, 0.86, Z(z - hz) - 0.05], [X(x + hx) + 0.05, 0.92, Z(z + hz) + 0.05], TIN, { bevel: 0.01 }); feet.push(solid(x - hx, x + hx, 0, 1, z - hz, z + hz));
  for (const d of [-1.5, 0, 1.5]) { turned(s, [X(x + d), 0.9, Z(z)], [[0.16, 0.02], [0.36, 0.12], [0.42, 0.2], [0.4, 0.2], [0.3, 0.12], [0, 0.1]], IRON, 16); s.box([X(x + d) - 0.2, 0.24, Z(z + hz) - 0.03], [X(x + d) + 0.2, 0.52, Z(z + hz) + 0.012], flat(1, 0.34, 0.06, 0.5)); s.lamp({ at: [X(x + d), 0.45, Z(z + hz) + 0.5], colour: [1, 0.42, 0.12], power: 26, reach: 5, kind: 'lamp' }); }
  for (let i = 0; i < 4; i++) turned(s, [X(x + hx) + 0.45, 0.72 + i * 0.22, Z(z)], [[0.3, 0], [0.31, 0.19], [0.27, 0.21], [0, 0.21]], CREAM, 16, { paints: [CREAM, BRASS, CREAM] }); s.box([X(x + hx) + 0.14, 0, Z(z) - 0.3], [X(x + hx) + 0.76, 0.72, Z(z) + 0.3], WOOD, { skip: 'y' }); feet.push(solid(x + hx + 0.1, x + hx + 0.8, 0, 1.6, z - 0.32, z + 0.32));
  for (const a of [-1, 1]) for (const c of [-1, 1]) { const px = x + a * (hx + 0.95), pz = z + c * 1.35; s.tube([[X(px), 0, Z(pz)], [X(px), 2.7, Z(pz)]], 0.045, IRON, 6); feet.push(solid(px - 0.06, px + 0.06, 0, 2.7, pz - 0.06, pz + 0.06)); }
  for (const c of [-1, 1]) s.quad(...((q: V3[]): [V3, V3, V3, V3] => (c > 0 ? [q[0]!, q[1]!, q[2]!, q[3]!] : [q[1]!, q[0]!, q[3]!, q[2]!]))([[X(x - hx - 1.15), 2.62, Z(z + c * 1.6)], [X(x + hx + 1.15), 2.62, Z(z + c * 1.6)], [X(x + hx + 1.15), 3.1, Z(z)], [X(x - hx - 1.15), 3.1, Z(z)]]), { scan: 'roof-tin', tint: [0.75, 0.34, 0.24], wet: 0.6, grime: 0.8 });
  s.box([X(x - hx - 1.1), 2.6, Z(z) - 1.4], [X(x + hx + 1.1), 2.66, Z(z) + 1.4], WOOD, { skip: 'Y' }); b.draw('lanterns', [X(x - hx - 1), 2.5, Z(z + 1.7)], 0, { seed: 301, open: true, to: [hx * 2 + 2, 0, 0] }); for (const d of [-1.4, 1.4]) s.lamp({ at: [X(x + d), 2.3, Z(z)], colour: rgb(WARM), power: 110, reach: 8, kind: 'lamp' });
  // the view: benches with their backs to the lions, and two glasses on their posts
  for (const [x0, x1] of VIEWS.benches) { s.box([X(x0), 0.41, Z(VIEWS.z) - 0.18], [X(x1), 0.46, Z(VIEWS.z) + 0.18], WOOD, { bevel: 0.01 }); for (const e of [x0 + 0.25, x1 - 0.25]) s.box([X(e) - 0.05, 0, Z(VIEWS.z) - 0.15], [X(e) + 0.05, 0.41, Z(VIEWS.z) + 0.15], IRON, { skip: 'yY' }); feet.push(solid(x0, x1, 0, 0.46, VIEWS.z - 0.18, VIEWS.z + 0.18)); }
  for (const [gx, gz] of VIEWS.glasses) { const c: V3 = [X(gx), 1.36, Z(gz)]; s.tube([[c[0], 0, c[2]], [c[0], 1.3, c[2]]], 0.045, IRON, 8); s.box([c[0] - 0.16, 0, c[2] - 0.16], [c[0] + 0.16, 0.05, c[2] + 0.16], IRON); s.tube([[c[0], c[1] + 0.06, c[2] + 0.3], [c[0], c[1], c[2] - 0.12]], 0.05, BRASS, 10); s.tube([[c[0], c[1], c[2] - 0.12], [c[0], c[1] - 0.05, c[2] - 0.46]], 0.075, BRASS, 10); feet.push(solid(gx - 0.12, gx + 0.12, 0, 1.4, gz - 0.12, gz + 0.12)); }
}

/** The wall of lanterns at the eastern end: five rows on a frame of bamboo, red below and gold on top, here and there one of jade. One sees it from the other end of the lane, behind the tree */
function lanterns(s: Shape, feet: Solid[]): void {
  const { x, z0, z1, high } = LANTERNS, CANE: Paint = { scan: 'wood-planks', tint: [0.75, 0.58, 0.34], wet: 0.4, grime: 0.4 }, ROWS: readonly RGB[] = [[1, 0.05, 0.03], [1, 0.12, 0.03], [1, 0.26, 0.04], [1, 0.42, 0.07], [1, 0.62, 0.2]];
  for (const z of [z0, (z0 + z1) / 2, z1]) { s.tube([[X(x), 0, Z(z)], [X(x), high + 0.25, Z(z)]], 0.055, CANE, 7); s.tube([[X(x) + 0.55, 0, Z(z)], [X(x), high * 0.7, Z(z)]], 0.04, CANE, 6); }
  ROWS.forEach((tint, k) => {
    const y = 0.92 + k * 0.72, n = k % 2 ? 8 : 9; s.tube([[X(x), y + 0.6, Z(z0) - 0.25], [X(x), y + 0.6, Z(z1) + 0.25]], 0.03, CANE, 6);
    for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (i + 0.5) / n, wide = 0.5 + ((i * 5 + k * 3) % 4) * 0.055; paper(s, [X(x) - 0.12, y + 0.56 - wide * 0.9, Z(z)], wide, (i * 3 + k * 5) % 11 === 4 ? JADE : tint); }
  });
  feet.push(solid(x - 0.32, x + 0.6, 0, high, z0 - 0.2, z1 + 0.2)); const m = (z0 + z1) / 2;
  s.lamp({ at: [X(x) - 1.2, 3.1, Z(m - 2)], colour: [1, 0.2, 0.07], power: 70, reach: 10, kind: 'lamp' }); s.lamp({ at: [X(x) - 1.2, 3.4, Z(m + 2)], colour: [1, 0.42, 0.12], power: 80, reach: 11, kind: 'lamp' });
}
/** The dyers' cloths at the western end, hung to dry from a beam over the railing. The evening sun stands behind them, 6 degrees high: without them it shone down the whole wet lane and burnt it white */
function cloths(s: Shape, feet: Solid[], shade: Solid[]): void {
  const { x, z0, z1, low, high } = CLOTHS, DYES: readonly RGB[] = [[0.62, 0.05, 0.03], [0.8, 0.36, 0.05], [0.05, 0.13, 0.3], [0.7, 0.09, 0.05], [0.05, 0.32, 0.24], [0.84, 0.5, 0.12]], n = DYES.length, wide = (z1 - z0) / n, ROWS = 9, COLS = 14;
  for (let i = 0; i <= n; i += 2) { const z = z0 + wide * i; s.tube([[X(x), 0, Z(z)], [X(x), high + 0.6, Z(z)]], 0.11, RED, 8); s.box([X(x) - 0.22, 0, Z(z) - 0.22], [X(x) + 0.22, 0.6, Z(z) + 0.22], RAW, { bevel: 0.03, skip: 'y' }); feet.push(solid(x - 0.22, x + 0.22, 0, 3, z - 0.22, z + 0.22)); }
  s.tube([[X(x), high + 0.12, Z(z0) - 0.5], [X(x), high + 0.12, Z(z1) + 0.5]], 0.08, RED, 7);
  DYES.forEach((dye, i) => {
    // (each hangs in soft folds, its hem swung a little out, paler where the light comes through)
    const a = z0 + wide * i + 0.14, w = wide - 0.28, foot = low + (i % 3) * 0.28, at = (u: number, v: number): V3 => [X(x) + Math.sin(u * 15 + i) * (0.05 + 0.1 * v) + 0.32 * v * v * Math.sin(i * 2.1 + 0.6), high + (foot - high) * v, Z(a + w * u)];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const u = (c + 0.5) / COLS, k = 0.78 + 0.13 * Math.sin(u * 15 + i) + 0.09 * Math.sin(u * 37 + i * 2.3 + r * 0.25), hem = r === ROWS - 1, p: Paint = { scan: 'plain', tint: hem ? [0.9 * k, 0.66 * k, 0.32 * k] : [dye[0] * k * 1.25, dye[1] * k * 1.25, dye[2] * k * 1.25], wet: 0.1, glow: hem ? 0.02 : 0.035 }, [q, b, d, e] = [at(c / COLS, r / ROWS), at((c + 1) / COLS, r / ROWS), at((c + 1) / COLS, (r + 1) / ROWS), at(c / COLS, (r + 1) / ROWS)]; s.quad(e, d, b, q, p); s.quad(d, e, q, b, p); }
  });
  shade.push(solid(x - 0.2, x + 0.2, low, high, z0, z1)); const m = (z0 + z1) / 2; for (const [z, colour] of [[m - 6, ROSE], [m, SUN], [m + 6, ROSE]] as const) s.lamp({ at: [X(x) + 1.7, 2.6, Z(z)], colour: rgb(colour), power: 80, reach: 9, kind: 'lamp' });
}
/** small lights over the ways, between the poles: many of them and none strong, so that no place is black and none burns */
const POOLS: readonly (readonly [x: number, z: number, colour: RGB])[] = [[-45, 70, WARM], [-38, 72.6, SUN], [-30, 71, ROSE], [-23, 77.6, WARM], [-14, 72, SUN], [-14, 79, WARM], [-2.6, 63.4, [1, 0.6, 0.3]], [1, 63.6, [1, 0.42, 0.2]], [31, 77.4, SUN], [34, 80.4, WARM],  [-1, 58, WARM], [3, 72.6, WARM], [10, 65.6, JADE], [10, 75.4, SUN], [18, 78.6, WARM], [28.6, 71, SUN], [27, 79, WARM], [33, 68.6, ROSE], [41, 70.4, WARM], [48.6, 69.8, JADE], [55, 73, SUN], [54, 78.6, WARM]];

/** Draws it into `b`, its damp paving into `wet`. `feet` stops him, `shade` the light */
export function openSquare(b: Block, wet: Shape): { feet: Solid[]; shade: Solid[] } {
  const s = b.walls, feet: Solid[] = [], shade: Solid[] = [], { west, middle, east } = DECKS;
  for (const { x0, x1, z0 } of [west, middle, east]) {
    const nx = Math.round((x1 - x0) / 3.1), nz = Math.round((south - z0) / 3.1), dx = (x1 - x0) / nx, dz = (south - z0) / nz;
    // (a band of dark stone down the crossing lane)
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = X(x0 + dx * i), c = a + dx, d = Z(z0 + dz * k), e = d + dz, lane = z0 + dz * (k + 0.5); wet.quad([a, 0.012, e], [c, 0.012, e], [c, 0.012, d], [a, 0.012, d], (lane > 69.4 && lane < 72.6) || (k + i) % 9 === 4 ? DARK : STONE); }
    s.box([X(x0), -0.9, Z(z0)], [X(x1), -0.01, Z(south)], RAW, { skip: 'Y' }); const q = solid(x0, x1, -0.9, 0, z0, south, 'floor'); feet.push(q); shade.push(q);
  }
  // under it: beams out over the gorge, each with a strut back to the foot of a column of the hall. (The Well's bridge goes through under the middle, x 2 to 12)
  for (const [x, z0, foot] of [[-46, 62.6, -29.6], [-37, 62.6, -29.4], [-29, 62.6, -29], [-19, 57, -19], [-13, 57, -18.4], [21, 65.6, 21], [31, 65.6, 31], [42, 65.6, 31.4], [54, 65.6, 31.6]] as const) { s.box([X(x) - 0.3, -1.9, Z(z0)], [X(x) + 0.3, -0.9, Z(south + 0.6)], SHAFT, { bevel: 0.03, skip: 'Y' }); for (const [t, down] of [[0.12, -15], [0.55, -9]] as const) s.tube([[X(x), -1.6, Z(z0 + (south - z0) * t)], [X(foot), down, Z(83.6)]], 0.24, IRON, 7); }
  // its edge: the same wall to the hip as everywhere, all the way round from column to column
  const low = (x0: number, z0: number, x1: number, z1: number): void => { feet.push(edge(s, Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1))); }, i = 0.2;
  low(west.x0 + i, south - i, EDGE.west, south - i); low(west.x0 + i, west.z0 + i, west.x0 + i, south - i); low(west.x0 + i, west.z0 + i, middle.x0 + i, west.z0 + i); low(middle.x0 + i, middle.z0 + i, middle.x0 + i, west.z0 + i); low(middle.x0 + i, middle.z0 + i, middle.x1 - i, middle.z0 + i); low(middle.x1 - i, middle.z0 + i, middle.x1 - i, east.z0 + i); low(middle.x1 - i, east.z0 + i, east.x1 - i, east.z0 + i); for (const [a, c] of STANDS ? [[east.z0 + i, BELOW.z0], [BELOW.z1, south - i]] : [[east.z0 + i, south - i]]) low(east.x1 - i, a!, east.x1 - i, c!); low(EDGE.east, south - i, east.x1 - i, south - i);
  for (const h of HOUSES) house(b, h, feet, shade); tree(b, feet); sights(b, feet); lanterns(s, feet); cloths(s, feet, shade); for (const [x, z, colour] of POOLS) s.lamp({ at: [X(x), 4.4, Z(z)], colour: rgb(colour), power: 150, reach: 9.5, kind: 'lamp' });
  for (const [n, line] of POLES.entries()) for (const [k, [x, z]] of line.entries()) {
    s.tube([[X(x), 0, Z(z)], [X(x), 5.3, Z(z)]], 0.06, RED, 7); s.box([X(x) - 0.16, 0, Z(z) - 0.16], [X(x) + 0.16, 0.5, Z(z) + 0.16], RAW, { bevel: 0.03, skip: 'y' }); feet.push(solid(x - 0.16, x + 0.16, 0, 3, z - 0.16, z + 0.16));
    const to = line[k + 1]; if (to) b.draw('lanterns', [X(x), 5.2, Z(z)], 0, { seed: 171 + n * 9 + k, open: true, to: [to[0] - x, 0, to[1] - z] }); s.lamp({ at: [X(x), 4.5, Z(z)], colour: rgb((k + n) % 2 ? SUN : WARM), power: 120, reach: 9, kind: 'lamp' });
  }
  // over the two western ways in, a gate of red beams: from the square one sees where it goes in
  for (const [a, c, text, colour] of [[-28.3, -19.7, '夜市', ROSE], [21.7, 30.3, '麵', JADE]] as const) { const m = (a + c) / 2; s.box([X(a), 5.2, Z(south) - 0.12], [X(c), 5.5, Z(south) + 0.12], RED, { bevel: 0.03 }); s.box([X(a), 6, Z(south) - 0.16], [X(c), 6.25, Z(south) + 0.16], RED, { bevel: 0.03 }); for (const e of [0, 180]) s.at([X(m), 5.8, Z(south) + (e ? -0.2 : 0.2)], e, () => { hangSign(s, text, { size: 1.5, colour: rgb(colour), edge: rgb(ROSE), power: 60, off: 0.3, turn: 0 }); }); }
  return { feet, shade };
}
