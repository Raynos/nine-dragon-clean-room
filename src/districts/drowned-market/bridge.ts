// The bridge in the east, the way in on foot: 18.5 m over the canyon to ring 1, under a roof of tin sheets. In the hall's metres (where.ts).
// In the middle 4 m are open to both sides and to the sky, with a chain only: there he lands and jumps on in mission 4's glide (`FALL` in the
// city's links.py). The slab and its two portals are the city's (drum.json); the rail, the roof, the boards and the light are ours.
import { hash2 } from '../../core/rng';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { COLD, TEAL, WARM, lantern, neonSign } from '../../look/parts/parts';
import { BRIDGE, round } from './where';

const TIN: Paint = { ...P.iron, tint: [0.62, 0.6, 0.56], grime: 0.8 }, /** its rails, m from its middle */ SIDE = BRIDGE.wide - 0.12, EAVES = 3.05, RIDGE = 3.75, /** half of what is open in the middle, m */ OPEN = 2.1;
export const SIDES = { open: OPEN, wide: SIDE } as const;
export function bridge(s: Set4): void {
  const { shape } = s, { deg, r, long, y } = BRIDGE, [cx, cz] = round(deg, r), half = (deg * Math.PI) / 360;
  shape.at([cx, y, cz], deg, () => {
    // boards across, some newer than others
    for (let k = 0; k < 46; k++) { const z = -long + 0.2 + k * 0.402, v = 0.75 + hash2(k, 5) * 0.45; shape.box([-SIDE + 0.04, 0, z - 0.19], [SIDE - 0.04, 0.02, z + 0.19], { ...P.planks, tint: [v, v * 0.96, v * 0.9], wet: 0.5 }); }
    for (const side of [-1, 1]) {
      const x = side * SIDE; for (const end of [-1, 1]) for (const [h, q] of [[1.1, 0.03], [0.62, 0.018], [0.2, 0.018]] as const) shape.tube([[x, h, end * OPEN], [x, h, end * long]], q, P.iron);
      for (const end of [-1, 1]) shape.tube([[x, 0, end * OPEN], [x, EAVES, end * OPEN]], 0.045, P.iron); shape.tube([-1, -0.5, 0, 0.5, 1].map((t): V3 => [x, 0.72 + t * t * 0.3, t * OPEN]), 0.014, P.iron, 5);
      for (let k = 0; k <= 8; k++) { if (k === 4) continue; const z = -long + (k * long) / 4, roofed = k > 0 && k < 8; shape.tube([[x, 0, z], [x, roofed ? EAVES : 1.1, z]], roofed ? 0.045 : 0.03, P.iron); if (roofed) shape.tube([[x, EAVES, z], [0, RIDGE, z]], 0.03, P.iron, 5); }
      // the roof in sheets, two of them gone: there one sees up between the houses
      for (let k = 0; k < 12; k++) { if (hash2(k, side + 9) < 0.14) continue; const z = -6.94 + k * 1.157; if (Math.abs(z + 0.58) < OPEN) continue; const lift = hash2(k, side + 20) * 0.04, a: V3 = [side * (SIDE + 0.35), EAVES - 0.06 + lift, z], b: V3 = [side * (SIDE + 0.35), EAVES - 0.06 + lift, z + 1.19], c: V3 = [0, RIDGE + 0.05 + lift, z + 1.19], d: V3 = [0, RIDGE + 0.05 + lift, z]; if (side > 0) { shape.quad(a, d, c, b, TIN); shape.quad(a, b, c, d, TIN); } else { shape.quad(a, b, c, d, TIN); shape.quad(a, d, c, b, TIN); } }
      // canvas on the side of the wind, up to the rail
      for (const k of side > 0 ? [1, 2, 5] : [6]) { const z = -long + (k * long) / 4, e = z + long / 4; shape.quad([x, 0.15, z], [x, 0.15, e], [x, 1.08, e], [x, 1.08, z], { ...P.cloth, tint: [0.3, 0.46, 0.44] }); shape.quad([x, 0.15, z], [x, 1.08, z], [x, 1.08, e], [x, 0.15, e], { ...P.cloth, tint: [0.3, 0.46, 0.44] }); }
    }
    for (const [i, z] of [-6.2, -3, 3.2, 6.4].entries()) {
      if (i % 2) { shape.tube([[0, RIDGE, z], [0, 2.75, z]], 0.008, P.black, 4); shape.at([0, 2.35, z], 0, () => lantern(shape, { size: 0.42 })); } else { shape.box([-0.6, 3.3, z - 0.06], [0.6, 3.36, z + 0.06], P.black); shape.box([-0.55, 3.26, z - 0.03], [0.55, 3.3, z + 0.03], { scan: 'plain', tint: COLD, glow: 0.8 }); }
      shape.lamp({ at: [0, i % 2 ? 2.3 : 3.1, z], colour: i % 2 ? WARM : COLD, power: 8, reach: 8, kind: 'lamp' });
    }
    // over the outer portal, to be read by who comes from the city
    shape.at([0, 3.72, 6.95], 0, () => neonSign(shape, '茶', { size: 0.9, colour: TEAL, power: 10 }));
  });
  for (const side of [-1, 1]) for (const end of [-1, 1]) { const a = half * 2, u = side * SIDE, v = (end * (long + OPEN)) / 2, x = cx + u * Math.cos(a) + v * Math.sin(a), z = cz - u * Math.sin(a) + v * Math.cos(a); s.solids.push({ x, y: y + 0.55, z, hx: 0.06, hy: 0.55, hz: (long - OPEN) / 2, rot: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }, tone: 'wall' }); }
}
