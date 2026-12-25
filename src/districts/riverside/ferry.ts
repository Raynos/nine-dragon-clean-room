// The old ferry house on the far bank, with its neon fish, and what stands about on the quay out of the same set. The house stands on piles in the water, astride the
// wall of the pump pit, which was a black block in the middle of the view. Its set has only a front and two sides, so its back, seen from the pit, is ours.
import type * as THREE from 'three/webgpu';
import { FERRY, FERRY_FLOOR, FERRY_FRONT, openFerry, type FerryName } from '../../look/catalogue/ferry';
import { Green } from '../../look/green/green';
import type { Solid } from '../../core/place';
import type { Shape, V3 } from '../../look/parts/shape';
import { BANK, STREET, TEA, by, over } from './where';

const RAD = 180 / Math.PI, Z = -99, FLOOR = STREET + 0.95, AT: V3 = [-39.7, FLOOR - FERRY_FLOOR, Z], TURN = over(Z) * RAD + 180, FISH: V3 = [8.7, FERRY_FLOOR + 3.95, 0.5];
/** out of the house's own frame */
const on = ([x, y, z]: V3): V3 => { const a = TURN / RAD, c = Math.cos(a), s = Math.sin(a); return [AT[0] + x * c + z * s, AT[1] + y, AT[2] - x * s + z * c]; };
/** the two sheds: from, to, how high, and whether a window is lit */ const SHEDS = [[4.95, 9.3, 3.75, 1], [-10.4, -4.95, 3.75, 0]] as const;
type Put = readonly [name: FerryName, z: number, out: number, turn: number];
const QUAY: readonly Put[] = [['rope-coil', -93.9, BANK + 1.35, 20], ['rope-thrown', -108.4, BANK + 1.5, 70], ['rope-coil', -81.7, BANK + 1.4, 200], ['fish-cart', -88, 19.3, 8], ['fish-rack', -76.4, 11.1, 80], ['tea-corner', TEA.z, TEA.out, 0], ['water-jars', -91.4, 19.4, 10], /* (under the end of the roofed bridge) */ ['river-shrine', -111.5, BANK + 0.8, 180]];
export async function ferry(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return []; const set = await openFerry(), g = new Green(); g.at(AT, TURN, () => set.put(g, 'ferry-house', { near: 2, dirt: 0.3 })); for (const part of ['fish-bracket', 'fish-glass', 'fish-scales'] as const) g.at(on(FISH), TURN, () => set.put(g, part, { near: 2, dirt: 0.3 }));
  for (const [name, z, out, turn] of QUAY) { const p = by(z, out); g.at([p.x, STREET + 0.03, p.z], over(z) * RAD + turn, () => set.put(g, name, { dirt: 0.3 })); } return [set.mesh(g)];
}
/** its back wall, and its light: two lamps over the water and the red of the fish on the bricks */
export function farBank(s: Shape): void {
  s.at(AT, TURN, () => { s.box([-4.85, FERRY_FLOOR, -3.2], [4.85, FERRY_FLOOR + 5.2, -3.05], { scan: 'tile-brown', tint: [0.6, 0.45, 0.38], grime: 0.8, wet: 0.4 }, { bevel: 0.01 });
    // a shed on either side, of what the river brought: planks, a tin roof, and somebody still up. The rest of the pit's bare wall is behind them
    for (const [x0, x1, high, lit] of SHEDS) { const F = FERRY_FLOOR, z = 0.55, wide = Math.round((x1 - x0) / 0.36), step = (x1 - x0) / wide;
      for (let i = 0; i < wide; i++) { const a = x0 + i * step, k = 0.7 + 0.5 * Math.abs(Math.sin(i * 12.9 + x0)); s.box([a + 0.008, F - 0.1, z - 0.05], [a + step - 0.008, F + high + 0.12 * Math.sin(i * 2.3), z + 0.012 * (i % 3)], { scan: 'wood-planks', tint: [0.92 * k, 0.72 * k, 0.54 * k], grime: 0.6, wet: 0.35 }, { bevel: 0.006 }); }
      s.box([x0, F - 0.22, -0.5], [x1, F - 0.08, z + 0.75], { scan: 'wood-dark', grime: 0.7, wet: 0.5 }, { bevel: 0.01 }); for (let x = x0 + 0.3; x < x1; x += 1.9) s.tube([[x, F - 3.2, z + 0.4], [x, F - 0.2, z + 0.4]], 0.09, { scan: 'wood-dark', grime: 0.8, wet: 0.8 }, 7);
      s.quad([x0 - 0.15, F + high - 0.35, z + 0.8], [x1 + 0.15, F + high - 0.35, z + 0.8], [x1 + 0.15, F + high + 0.25, -0.6], [x0 - 0.15, F + high + 0.25, -0.6], { scan: 'roof-tin', tint: [0.8, 0.62, 0.52], grime: 0.8, wet: 1 }); s.quad([x1 + 0.15, F + high - 0.37, z + 0.8], [x0 - 0.15, F + high - 0.37, z + 0.8], [x0 - 0.15, F + high + 0.23, -0.6], [x1 + 0.15, F + high + 0.23, -0.6], { scan: 'roof-tin', tint: [0.4, 0.3, 0.26], grime: 0.8 });
      const m = (x0 + x1) / 2, w = lit ? { scan: 'plain', tint: [1, 0.56, 0.22] as const, glow: 0.2 } : { scan: 'plain', tint: [0.03, 0.05, 0.06] as const }; s.box([m - 0.62, F + 1.05, z], [m + 0.62, F + 2.15, z + 0.05], { scan: 'wood-dark', grime: 0.4 }, { bevel: 0.01 }); for (const k of [-1, 1]) s.box([m + k * 0.3 - 0.25, F + 1.13, z + 0.04], [m + k * 0.3 + 0.25, F + 2.07, z + 0.056], w); }
    // (old bricks are nearly black: they want more light than plaster)
    for (const x of [-3, 1.6]) s.lamp({ at: [x, FERRY_FLOOR + 3.1, FERRY_FRONT + 2.1], colour: [1, 0.66, 0.38], power: 70, reach: 9, kind: 'lamp' }); // (the fish stands on the right shed's roof, on two pipes)
    for (const k of [-0.3, 0.3]) s.tube([[FISH[0] + k, FERRY_FLOOR + 3.4, 0.42], [FISH[0] + k, FISH[1] + 2.2, 0.42]], 0.035, { scan: 'metal-flaking', grime: 0.7 }, 6);
    s.lamp({ at: [FISH[0] - 0.4, FISH[1] + 1.1, 1.9], colour: [1, 0.1, 0.3], power: 170, reach: 8, kind: 'lamp' }); });
}
/** what of it lies in the water */
export const FAR: readonly { at: V3; hue: V3 }[] = [{ at: on([FISH[0], FISH[1] + 1.3, 0.8]), hue: [3, 0.26, 0.7] }, { at: on([1.6, FERRY_FLOOR + 1.6, FERRY_FRONT + 0.3]), hue: [1.2, 0.7, 0.26] }, { at: on([-1.4, FERRY_FLOOR + 1.6, FERRY_FRONT + 0.3]), hue: [1, 0.6, 0.28] },
  // (windows and doors along the far bank, low over the water: their true pictures would lie under the quay's edge)
  ...([[-79, 0], [-85, 1], [-106, 0], [-119, 1]] as const).map(([z, rose]): { at: V3; hue: V3 } => { const p = by(z, -BANK); return { at: [p.x, STREET + 0.5, p.z], hue: rose ? [1, 0.14, 0.3] : [1, 0.55, 0.2] }; }), ...[-3.4, 1.6].map((x, i): { at: V3; hue: V3 } => { const p = on([x, 0, FERRY_FRONT]); return { at: [p[0], STREET + 0.5, p[2]], hue: i ? [1, 0.58, 0.22] : [0.5, 0.75, 1] }; })];
/** what of it stands in his way */
export function stuff(): { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }[] {
  return [{ x: AT[0], y: FLOOR + 3, z: AT[2], hx: 4.9, hy: 4, hz: 2.6, yaw: TURN / RAD }, ...QUAY.filter(([n]) => !n.startsWith('rope')).map(([name, z, out, turn]) => { const p = by(z, out), [w, h, d] = FERRY[name].size; /* (to a finger over what is drawn: at 0.62 m the arrow's look for a free way, 0.6 over his feet, passed over the tea table, and he stood at it) */ const top = h! + 0.05; return { x: p.x, y: STREET + top / 2, z: p.z, hx: w! / 2, hy: top / 2, hz: d! / 2, yaw: over(z) + turn / RAD }; })];
}
/** The sheds: the tin roof, the boards under it and the planks along the water. From the end of the roofed bridge one steps on to the northern one's roof, and sank into it */
export function shedSolids(): Solid[] {
  const half = TURN / RAD / 2, [sy, cy] = [Math.sin(half), Math.cos(half)], lean = Math.atan(0.6 / 1.4), [sx, cx] = [Math.sin(lean / 2), Math.cos(lean / 2)], F = FERRY_FLOOR, thick = 0.06;
  return SHEDS.flatMap(([x0, x1, high]): Solid[] => {
    const m = (x0 + x1) / 2, w = (x1 - x0) / 2, put = (tone: Solid['tone'], y0: number, y1: number, z0: number, z1: number): Solid => { const [x, y, z] = on([m, (y0 + y1) / 2, (z0 + z1) / 2]); return { tone, x, y, z, hx: w, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot: { x: 0, y: sy, z: 0, w: cy } }; };
    const [x, y, z] = on([m, F + high - 0.05 - thick * Math.cos(lean), 0.1 - thick * Math.sin(lean)]);
    return [{ tone: 'floor', x, y, z, hx: w + 0.15, hy: thick, hz: Math.hypot(1.4, 0.6) / 2, rot: { x: cy * sx, y: sy * cx, z: -sy * sx, w: cy * cx } }, put('wall', F - 0.1, F + high - 0.35, 0.4, 0.56), put('floor', F - 0.22, F - 0.08, -0.5, 1.3)];
  });
}
