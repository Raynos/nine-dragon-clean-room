// All of the spiral that stands still, drawn and reckoned without a picture, so that a worker can do it (src/zone/city/shapes.ts).
import type { Solid } from '../../core/place';
import type { Turned } from '../../look/light/boxes';
import { Shape } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { rises } from '../ring-rail';
import { HALF, RAD } from '../white-wards/where';
import { bayOf, fence, railsOf } from './fronts';
import { stops } from './put';
import { STANDS } from './rooms';
import { block, shaft, shaftSolids } from './shaft';
import { AT, BAYS, CEILING, DEEP, FENCE, HOUSES, LATE, NEXT, RAIL, ROOMS_AT, SKIN, on, tradeOf, turnOf } from './where';

/** the street's own: fronts, rooms, the rail */
function street(): Solid[] {
  const out: Solid[] = []; for (const bay of BAYS) {
    const kind = ROOMS_AT[bay]; if (kind) { out.push(block(bay, -HALF, -2.09, 0, CEILING, -.3, .05), block(bay, 2.09, HALF, 0, CEILING, -.3, .05), block(bay, -HALF, HALF, CEILING, SKIN, -.3, .1)); if (kind !== 'door') out.push(block(bay, -2.9, 2.9, 0, CEILING, -DEEP - .3, -DEEP)); for (const [a, b, y, c, d] of STANDS[kind]) out.push(block(bay, a, b, 0, y, c, d)); }
    else { const high = Math.min(HOUSES[bay]![0], SKIN); out.push(block(bay, -HALF, HALF, 0, high + (high < SKIN ? .8 : 0), -.3, .02)); }
    for (const [a, b] of railsOf(bay)) if (b - a > .15) for (const [p, q, up] of rises(a - .02, b + .05, LATE.has(bay))) out.push(block(bay, p, q, -1.1, 1.18 + up, RAIL.z - .06, RAIL.z + .06));
  }
  for (const bay of FENCE.bays) for (const [p, q, up] of rises(FENCE.x0 - .05, FENCE.x1 + .05)) out.push(block(bay, p, q, -1.1, FENCE.high + up, FENCE.z - .05, FENCE.z + .05));
  for (const { bay, at: [ax, ay, az], half: [hx, hy, hz], turn } of stops()) { const [x, y, z] = on(bay, ax, ay, az), h = (turnOf(bay) + turn) * RAD / 2; out.push({ x, y, z, hx, hy, hz, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' }); } return out;
}
/** in the tower's own metres */
export const solids = (): Solid[] => [...street(), ...shaftSolids()];
export const shapes: Shapes = ({ phone }) => {
  const parts = { cloth: new Shape(), wire: new Shape(), glass: new Shape() }, cloth = new Shape(), light: Turned[] = []; for (const bay of BAYS) bayOf(parts[tradeOf(bay)], bay); fence(parts.glass); shaft(parts, cloth, phone);
  for (const bay of BAYS) { const a = turnOf(bay) * RAD, wall = (y0: number, y1: number, z: number): void => { const [x, y, q] = on(bay, 0, (y0 + y1) / 2, z); light.push({ x, y, z: q, hx: HALF, hy: (y1 - y0) / 2, hz: .12, yaw: a }); }; if (ROOMS_AT[bay]) { wall(CEILING, NEXT, -.15); const [x, y, z] = on(bay, 0, CEILING + .1, -3); light.push({ x, y, z, hx: 2.4, hy: .12, hz: 2.9, yaw: a }); } else wall(0, Math.min(HOUSES[bay]![0], NEXT), -.15); }
  return { look: { shapes: { 'spiral-cloth': parts.cloth, 'spiral-wire': parts.wire, 'spiral-glass': parts.glass, 'spiral-hung': cloth } }, lamps: [parts.cloth, parts.wire, parts.glass].flatMap((s) => s.lamps), solids: light, at: AT, ground: { solids: solids() }, prints: [] };
};
