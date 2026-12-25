// All of the three turns that stands still, drawn and reckoned without a picture, so that a worker can do it (src/zone/city/shapes.ts).
import type { Solid } from '../../core/place';
import { Green } from '../../look/green/green';
import { line } from '../../look/green/washing';
import type { Turned } from '../../look/light/boxes';
import { Shape, type V3 } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { rises } from '../ring-rail';
import { HALF, RAD } from '../white-wards/where';
import { RAIL, bayOf } from './fronts';
import { DARK } from './paint';
import { stops } from './put';
import { STANDS, bunch } from './rooms';
import { AT, BAYS, CEILING, DEEP, FIRST, HOUSES, LAST, NEXT, ROOMS_AT, SKIN, on, tradeOf, turnOf } from './where';

/** a solid box in a bay's own metres */
export function block(bay: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid {
  const [x, y, z] = on(bay, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), h = turnOf(bay) * RAD / 2; return { x, y, z, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' };
}
export function solids(): Solid[] {
  const out: Solid[] = [];
  for (const bay of BAYS) {
    const kind = ROOMS_AT[bay]; if (kind) { out.push(block(bay, -HALF, -2.09, 0, CEILING, -.3, .05), block(bay, 2.09, HALF, 0, CEILING, -.3, .05), block(bay, -HALF, HALF, CEILING, SKIN, -.3, .1), block(bay, -2.9, 2.9, 0, CEILING, -DEEP - .3, -DEEP)); for (const [a, b, y, c, d] of STANDS[kind]) out.push(block(bay, a, b, 0, y, c, d)); }
    else { const high = Math.min(HOUSES[bay]![0], SKIN); out.push(block(bay, -HALF, HALF, 0, high + (high < SKIN ? .8 : 0), -.3, .02)); }
    for (const [p, q, up] of rises(RAIL.x0 - .05, RAIL.x1 + .1)) out.push(block(bay, p, q, -1.1, 1.18 + up, RAIL.z - .06, RAIL.z + .06));
  }
  for (const { bay, at: [ax, ay, az], half: [hx, hy, hz], turn } of stops()) { const [x, y, z] = on(bay, ax, ay, az), h = (turnOf(bay) + turn) * RAD / 2; out.push({ x, y, z, hx, hy, hz, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' }); }
  // over the gate's own bays the wards' card draws two fronts where the city has a hole
  for (const bay of [-19, -20]) out.push(block(bay, -HALF, HALF, 0, SKIN, -.3, .02)); return out;
}
/** what hangs over the hollow from rail to rail, never through its middle: sheets, then bunches of herbs, then towels. From bay, to bay, both heights */
const OVER = [[-27, -35, 6.2, 7.4], [-31, -41, 7.2, 6], [-37, -44, 6.4, 7], [-29, -38, 9.4, 9]] as const, TOWELS = [[-64, -72, 6.4, 7], [-70, -80, 7, 6.2], [-77, -86, 6.4, 7.2]] as const, BUNCHES = [[-46, -54, 6.6, 7.2], [-51, -61, 7, 6.2], [-56, -63, 8.4, 8]] as const;
export const shapes: Shapes = ({ phone }) => {
  const parts = { wash: new Shape(), herb: new Shape(), hair: new Shape() }, cloth = new Green(), light: Turned[] = []; for (const bay of BAYS) bayOf(parts[tradeOf(bay)], bay);
  const up = (bay: number, y: number): V3 => on(bay, 0, y, 4.2); for (const [i, [a, b, y, w]] of OVER.entries()) if (!phone || i < 2) line(cloth, parts.wash, up(a, y), up(b, w), { seed: 60 + i, near: 0, only: ['linen', 'sheet', 'linen', 'blouse', 'linen', 'towel'], smooth: .6 }); for (const [i, [a, b, y, w]] of TOWELS.entries()) if (!phone || i < 2) line(cloth, parts.hair, up(a, y), up(b, w), { seed: 80 + i, near: 0, only: ['towel', 'towel', 'vest', 'towel'], smooth: .5 });
  for (const [k, [a, b, y, w]] of BUNCHES.entries()) { const s = parts.herb, p = up(a, y), q = up(b, w), n = 15, at = (t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - Math.sin(t * Math.PI) * 1.1, p[2] + (q[2] - p[2]) * t]; s.tube(Array.from({ length: 13 }, (_, i) => at(i / 12)), .014, DARK, 4); for (let i = 1; i < n; i++) { const [x, h, z] = at(i / n), long = .5 + (i * 7 + k) % 5 * .13; bunch(s, [x, h, z], long + .1, .15, i + k * 2); } }
  for (const bay of BAYS) { const a = turnOf(bay) * RAD, wall = (y0: number, y1: number, z: number): void => { const [x, y, q] = on(bay, 0, (y0 + y1) / 2, z); light.push({ x, y, z: q, hx: HALF, hy: (y1 - y0) / 2, hz: .12, yaw: a }); }; if (ROOMS_AT[bay]) { wall(CEILING, NEXT, -.15); const [x, y, z] = on(bay, 0, CEILING + .1, -3); light.push({ x, y, z, hx: 2.4, hy: .12, hz: 2.9, yaw: a }); } else wall(0, Math.min(HOUSES[bay]![0], NEXT), -.15); }
  return { look: { shapes: { 'ring-wash': parts.wash, 'ring-herb': parts.herb, 'ring-hair': parts.hair }, cloth }, lamps: Object.values(parts).flatMap((s) => s.lamps), solids: light, at: AT, ground: { solids: solids() }, prints: [] };
};
export { FIRST, LAST };
