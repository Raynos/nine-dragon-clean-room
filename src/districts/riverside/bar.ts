// The bar of gravel along the west bank: at low water one walks on it, at high water the river stands to his chest over it. With the stone edge of the
// quay, the two flights of steps that go down to it, and the marks that show how high the river comes.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { P, type Paint, type Shape, type V3 } from '../../look/hall/paints';
import { HIGH } from './tide';
import { BANK, NORTH, SOUTH, STREET, by, over } from './where';

/** its back against the bank and its edge in the stream: m from the river's middle, and how high it lies there */
const BACK = { out: BANK - 0.4, y: 63.3 }, EDGE = { out: 1.4, y: 62.95 }, FOOT = { out: 0.2, y: 62.2 };
export const BAR = { from: NORTH + 5, to: SOUTH - 5, back: BACK, edge: EDGE } as const;
/** the flights of steps: where along the quay, and how wide */
export const STEPS = [{ z: -116.5, wide: 4.4 }, { z: -87.5, wide: 5.6 }] as const;
const EVERY = 3, TREADS = 5, OUT = 0.42;
const GRAVEL: Paint = { scan: 'rock-dark', tint: [1.5, 1.4, 1.2], grime: 0.3, wet: 0.6 }, STONE: Paint = { ...P.stone, tint: [0.6, 0.6, 0.56], wet: 0.5 }, SLIME: Paint = { scan: 'concrete-stained', tint: [0.3, 0.38, 0.27], grime: 1, wet: 0.9 };

/** how high the bar lies at `z`, `out` metres from the river's middle: lumpy, and tapering out at both ends */
export function lies(z: number, out: number): number {
  const t = Math.min(1, Math.max(0, (out - EDGE.out) / (BACK.out - EDGE.out))), end = Math.min(1, Math.max(0, Math.min(z - BAR.from, BAR.to - z) / 5)), wave = 0.05 * Math.sin(z * 0.9 + out * 1.7) + 0.05 * Math.sin(z * 0.37 - out * 0.8);
  return out < EDGE.out ? FOOT.y + (EDGE.y - FOOT.y) * Math.max(0, (out - FOOT.out) / (EDGE.out - FOOT.out)) * end : FOOT.y + (EDGE.y + (BACK.y - EDGE.y) * t + wave - FOOT.y) * end;
}
export function bar(s: Shape): void {
  const outs = [FOOT.out, EDGE.out, 2.6, 4, 5.4, 6.7, BACK.out], n = Math.round((BAR.to - BAR.from) / 1.5), at = (i: number, j: number): V3 => { const z = BAR.from + ((BAR.to - BAR.from) * i) / n, o = outs[j]! + (j && j < outs.length - 1 ? 0 : j ? 0.8 : 0.5 * Math.sin(z * 0.6)), p = by(z, o, lies(z, outs[j]!)); return [p.x, p.y, p.z]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < outs.length - 1; j++) s.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), GRAVEL);
  // stones on it, thicker where the stream sorts them
  for (let i = 0; i < 150; i++) { const z = BAR.from + 2 + hash2(41, i) * (BAR.to - BAR.from - 4), o = 1.2 + hash2(42, i) ** 1.6 * 6, r = 0.07 + hash2(43, i) ** 3 * 0.3, p = by(z, o, lies(z, o) - r * 0.35); s.at([p.x, p.y, p.z], hash2(44, i) * 360, () => s.box([-r, 0, -r * 0.7], [r, r * 0.9, r * 0.7], { scan: 'rock-dark', tint: [1.6, 1.55, 1.4], grime: 0.3, wet: 0.6 }, { bevel: r * 0.4, skip: 'y' })); }
}
/** the quay's edge in blocks, green up to where the river comes; the steps; and at each a post with the marks */
export function edge(s: Shape): void {
  for (let z = NORTH; z < SOUTH; z += 2) {
    const mid = z + 1, p = by(mid, BANK + 0.35), gap = STEPS.some((q) => Math.abs(q.z - mid) < q.wide / 2 + 0.6); s.at([p.x, STREET, p.z], over(mid) * 180 / Math.PI, () => {
      const l = 1.04; s.box([-l, HIGH - STREET, -0.5], [l, gap ? 0.03 : 0.16, 0.55], STONE, { bevel: 0.03, skip: 'y' }); if (!gap) s.box([-l, -4, 0], [l, HIGH - STREET, 0.52], SLIME, { skip: 'yYz' });
    });
  }
  for (const q of STEPS) { const p = by(q.z, BANK + 0.4); s.at([p.x, STREET, p.z], over(q.z) * 180 / Math.PI, () => {
    const w = q.wide / 2; for (let i = 0; i < TREADS; i++) s.box([-w, -1.6, 0.1 + i * OUT], [w, -0.14 * (i + 1), 0.1 + (i + 1) * OUT + 0.03], i ? SLIME : STONE, { bevel: 0.02, skip: 'yz' });
    for (const k of [-1, 1]) { s.box([k * (w + 0.18) - 0.18, -1.6, -0.3], [k * (w + 0.18) + 0.18, 0.5, 0.35], STONE, { bevel: 0.04, skip: 'y' }); s.box([k * (w + 0.18) - 0.18, -1.6, 0.35], [k * (w + 0.18) + 0.18, 0.02, 2.4], SLIME, { bevel: 0.03, skip: 'y' }); }
    // a white board a hand wide, a black line every ten centimetres and a red one where the river stops
    s.box([w + 0.38, -1.5, 0.36], [w + 0.6, 0.45, 0.4], { scan: 'plain', tint: [0.62, 0.6, 0.52], wet: 0.2 }, { bevel: 0.005 }); for (let i = 0; i < 18; i++) s.box([w + 0.38, -1.42 + i * 0.1, 0.4], [w + (i % 5 ? 0.46 : 0.54), -1.4 + i * 0.1, 0.404], { scan: 'plain', tint: [0.02, 0.02, 0.02] });
    s.box([w + 0.37, HIGH - STREET - 0.015, 0.4], [w + 0.61, HIGH - STREET + 0.015, 0.408], { scan: 'plain', tint: [0.6, 0.04, 0.03] });
  }); }
}
/** Its edge in the stream, half a metre and more under water at high tide: he goes down into the river over it, and it held nobody. (For him alone: the enemies' floors end above it) */
export function foot(): Solid[] {
  const out: Solid[] = []; for (let z = BAR.from + EVERY / 4; z < BAR.to + EVERY / 4; z += EVERY / 2) for (const [a, b] of [[-0.35, 0.5], [0.5, 1], [1, EDGE.out]] as const) { const o = (a + b) / 2, p = by(z, o, lies(z, Math.max(o, FOOT.out)) - 0.5), t = over(z) / 2; out.push({ tone: 'floor', x: p.x, y: p.y, z: p.z, hx: EVERY / 4 + 0.05, hy: 0.5, hz: (b - a) / 2 + 0.02, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }); }
  return out;
}
/** what of it one stands on */
export function solids(): Solid[] {
  const out: Solid[] = [], put = (z: number, o: number, y: number, hx: number, hy: number, hz: number): void => { const p = by(z, o, y - hy), a = over(z) / 2; out.push({ tone: 'floor', x: p.x, y: p.y, z: p.z, hx, hy, hz, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }); };
  for (let z = BAR.from + EVERY / 2; z < BAR.to; z += EVERY) for (const [a, b] of [[EDGE.out, 3.4], [3.4, 5.4], [5.4, BACK.out + 0.8]] as const) { const o = (a + b) / 2; put(z, o, lies(z, o), EVERY / 2 + 0.05, 0.5, (b - a) / 2 + 0.02); }
  for (const q of STEPS) for (let i = 0; i < TREADS; i++) put(q.z, BANK + 0.4 - 0.1 - (i + 0.5) * OUT, STREET - 0.14 * (i + 1), q.wide / 2, 0.7, OUT / 2);
  return out;
}
