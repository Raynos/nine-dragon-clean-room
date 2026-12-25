// All of the White Wards that is drawn and reckoned, without a picture, so that a worker can do it while he is still somewhere else (src/zone/city/shapes.ts).
import type { Solid } from '../../core/place';
import type { Turned } from '../../look/light/boxes';
import { Green } from '../../look/green/green';
import { line, poles } from '../../look/green/washing';
import { Shape, type V3 } from '../../look/parts/shape';
import type { Drawn, Shapes } from '../../zone/city/shapes';
import { card as above } from '../ring-above/card';
import { BELOW, STANDING, WITHIN } from './below';
import { FRONTS, farFronts, front, mouth, type Front, type Kit } from './front';
import { rises } from '../ring-rail';
import { RAIL, TOP, clothe, rail, porch, porchSolids } from './tower';
import { AT, HALF, RAD, aside, on, turnOf } from './where';

/** a solid box in a bay's own metres */
function block(bay: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, more: Partial<Solid> = {}, turn = 0): Solid {
  const [x, y, z] = on(bay, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), h = ((turnOf(bay) + turn) * RAD) / 2; return { x, y, z, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall', ...more };
}
function frontSolids(f: Front): Solid[] {
  const h = mouth(f)!, { bay, kind } = f, out = [block(bay, -HALF, HALF, h[3], TOP, -0.3, 0)], closed = kind !== 'gate' && kind !== 'yard' && kind !== 'open';
  if (closed) return [...out, block(bay, -HALF, HALF, 0, h[3], -0.3, 0)];
  out.push(block(bay, -HALF, h[0], 0, h[3], -0.3, 0), block(bay, h[2], HALF, 0, h[3], -0.3, 0)); return out;
}
/** what stands in the open rooms: metres of its bay */
const STANDS: readonly (readonly [bay: number, x0: number, x1: number, y: number, z0: number, z1: number])[] = [
  [2, -2.07, 0.55, 0.99, -0.67, -0.03], [2, -2.4, 2.4, 1.75, -4.4, -3.8], [3, -2.72, -1.48, 1.8, 0.14, 0.58], [-1, -2.6, -1.8, 0.95, 0.2, 1.2],
  [5, -2.35, -0.85, 0.8, 0.36, 0.88], [5, -2.6, 2.6, 3.3, -5.8, -5.5], [5, 0.4, 1.9, 0.9, -3.7, -3], [5, -2.45, -1.35, 0.95, -3.55, -1.35], [5, -2.6, -1.55, 1.2, -3.4, -2.7], [5, 1.7, 2.45, 0.8, -2.35, -0.8], [5, 2.05, 2.6, 0.8, -5.5, -4], [5, -0.55, 0.15, 0.95, -5.45, -4.55],
  [8, -0.55, 0.75, 0.46, -3.4, -1.4], [8, -2.4, 2.4, 3.3, -4.6, -4.35], [8, -2.3, -0.6, 1.7, -4.36, -3.95], [9, -1.15, -0.1, 1.1, -3.2, -1.5], [9, -2.1, -1.4, 1, -2.05, -1.45], [9, -2.2, -1.0, 2.2, -3.3, -2.85], [9, -2.5, 2.5, 3.3, -5, -4.75], [9, -2.2, 1.6, 1.7, -4.76, -4.1],
  [11, -2.65, -2.05, 0.95, 0.12, 0.75], [12, -2.8, 2.8, 4.4, -6.15, -5.87], [12, -2.8, -2, 1, -5.7, -3.6], [12, 2.05, 2.7, 0.95, -5.7, -4.3], [12, -1.1, -0.3, 0.95, -5.75, -4.75], [12, 0, 1.85, 1.75, -5.75, -5.45], [13, -2.4, 2.4, 3.3, -3.4, -3.1],
];
/** `first`: the first street alone, as mission 14 has it */
export function solids(first = false): Solid[] {
  const { x0, x1, z } = RAIL, out = (first ? FRONTS : [...BELOW, ...FRONTS]).flatMap(frontSolids);
  for (const [bay, a, b, y, c, d] of first ? STANDS : [...STANDS, ...STANDING]) out.push(block(bay, a, b, 0, y, c, d));
  for (const [ax, bx, ay, by, az, bz] of porchSolids) out.push({ x: (ax + bx) / 2, y: (ay + by) / 2, z: (az + bz) / 2, hx: (bx - ax) / 2, hy: (by - ay) / 2, hz: (bz - az) / 2, rot: { x: 0, y: 0, z: 0, w: 1 }, tone: 'wall' });
  // the rail reaches under its own floor, so that nothing is open where the next bay stands higher
  for (let bay = -24; bay < 23; bay++) for (const [p, q, up] of rises(x0 - 0.05, x1 + 0.1)) out.push(block(bay, p, q, -1.1, 1.15 + up, z - 0.06, z + 0.06));
  // and over all of it an unseen edge that holds him alone, or a leap at a run takes him over: tools/zone/rails.mjs passes over a rail as deep as this one. Each runs on to where it meets the next bay's (x 2.19), or he slides out between the two
  for (let bay = -24; bay < 23; bay++) out.push({ ...block(bay, x0 - 0.05, 2.35, 1, 9, z - 0.06, z + 0.06), edge: 1 });
  return out;
}
export const shapes = (({ phone, first = false }: { readonly phone: boolean; readonly first?: boolean }): Drawn => {
  const tower = new Shape(), street = new Shape(), rooms = new Shape(), far = new Shape(), cloth = new Green(), light: Turned[] = [], glow = { air: new Shape(), cold: new Shape(), tooth: new Shape(), eye: new Shape(), foot: new Shape() };
  clothe(tower, light); for (const f of FRONTS) front({ s: f.kind === 'open' || f.kind === 'glass' || f.kind === 'yard' ? rooms : street, glow } satisfies Kit, f);
  if (!first) for (const f of BELOW) front({ s: f.kind === 'open' || f.kind === 'yard' ? rooms : street, glow }, f, false, WITHIN[f.bay]); /* (the bays over the white door belong to ../ring-above, which stands whenever this one does) */ const to = first || !above.open ? 23 : 13; farFronts({ s: far, glow }, first ? -1 : -12, to); porch(street);
  for (let bay = -24; bay < Math.min(23, to + 1); bay++) rail(bay >= (first ? -1 : -12) && bay <= 13 ? street : far, bay, bay < (first ? -3 : -14) || bay > 15);
  // sheets and gowns over the hollow, from rail to rail, always aslant and never through its middle; and on canes under the upper windows
  const up = (bay: number, y: number): V3 => on(bay, 0, y, 4.2);
  for (const [i, [a, b, y, w]] of ([[2, 11, 6.4, 8.2], [5, 16, 7.6, 5.4], [-1, 8, 8.6, 7], [10, 19, 6.8, 5.2], [-8, 3, 6, 4.6], [-16, -5, 7, 7]] as const).entries()) line(cloth, street, up(a, y), up(b, w), { seed: 20 + i, near: 0, only: ['linen', 'sheet', 'blouse', 'linen', 'towel', 'dress'], smooth: 0.6 });
  if (!phone) for (const bay of [0, 4, 10, 13, 15, 18, 21].filter((q) => q <= to)) { const at = on(bay, 0, bay === 4 ? 6.75 : 6.7, 0.05), t = turnOf(bay), s = bay <= 13 ? street : far; cloth.at(at, t, () => s.at(at, t, () => poles(cloth, s, { seed: bay + 5, near: 0, wide: 3.6, out: 1.0, rows: 1, only: 'whites' }))); }
  for (const f of first ? FRONTS : [...BELOW, ...FRONTS]) { const a = turnOf(f.bay) * RAD, h = mouth(f)!, wall = (x0: number, x1: number, y0: number, y1: number, zz = -0.15): void => { const [x, y, z] = on(f.bay, (x0 + x1) / 2, (y0 + y1) / 2, zz); light.push({ x, y, z, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: 0.12, yaw: a }); }; wall(-HALF, HALF, h[3], TOP); if (h[1] > 0) wall(-HALF, HALF, 0, h[1]); if (h[2] < HALF - 1) wall(h[2], HALF, 0, h[3]); if (f.kind === 'open') { const [x, y, z] = on(f.bay, 0, 3.6, -3); light.push({ x, y, z, hx: aside(-3), hy: 0.12, hz: 2.9, yaw: a }); } }
  return { look: { shapes: { 'wards-tower': tower, 'wards-street': street, 'wards-rooms': rooms, 'wards-far': far, 'wards-air': glow.air, 'wards-cold': glow.cold, 'wards-tooth': glow.tooth, 'wards-eye': glow.eye, 'wards-foot': glow.foot }, cloth }, lamps: [tower, street, rooms, far].flatMap((s) => s.lamps), solids: light, at: AT, ground: { solids: solids(first) }, prints: [] };
}) satisfies Shapes;
