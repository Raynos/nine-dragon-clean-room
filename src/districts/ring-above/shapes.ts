// All of the street over the white door and of the one on the crown that stands still, drawn and reckoned without a picture, so that a worker can do it (src/zone/city/shapes.ts).
import type { Solid } from '../../core/place';
import { Block } from '../../look/kit/block';
import type { Turned } from '../../look/light/boxes';
import { Shape } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { mouth } from '../white-wards/front';
import { rises } from '../ring-rail';
import { RAIL, TOP as SKIN } from '../white-wards/tower';
import { BOILERS, LINEN, POSTS, UP, crown, runs, type Run } from './crown';
import { AT, CRATES, CROWN, FIRST, FOOT, H, HALF, IN, LANDING, LAST, LEG, LEGS, RAD, STEP, STILTS, TOP, half, on, outOf, turnOf } from './where';
import { bodies } from './props';
import { FRONTS, LOW, ROOM_STANDS, street } from './street';

/** a solid box in a bay's own metres */
function block(bay: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall', turn = 0): Solid {
  const [x, y, z] = on(bay, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), h = (turnOf(bay) + turn) * RAD / 2; return { x, y, z, hx: Math.abs(x1 - x0) / 2, hy: (y1 - y0) / 2, hz: Math.abs(z1 - z0) / 2, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone };
}
/** a wall along a line of the bay's floor */
const along = (bay: number, [ax, az, bx, bz, y, y2 = y]: Run, high: number, e = .06): Solid => { const long = Math.hypot(bx - ax, bz - az), q = block(bay, (ax + bx - long) / 2, (ax + bx + long) / 2, y - .3, y2 + high, (az + bz) / 2 - e, (az + bz) / 2 + e, 'wall', Math.atan2(-(bz - az), bx - ax) / RAD); return q; };
/** Under the houses there is 1.96 m over the last step: enough for him, but not to be lifted on to a step. So a slope lies through the steps there */
function ramp(bay: number, z0: number): Solid {
  const run = 2.09, tilt = Math.atan2(STEP, run) / 2, h = turnOf(bay + .5) * RAD / 2, e = .1, [x, y, z] = on(bay + .5, -run / 2 + Math.sin(2 * tilt) * e, H - Math.cos(2 * tilt) * e, (z0 + IN) / 2);
  return { x, y, z, hx: Math.hypot(run, STEP) / 2, hy: e, hz: (IN - z0) / 2, rot: { x: Math.sin(h) * Math.sin(tilt), y: Math.sin(h) * Math.cos(tilt), z: Math.cos(h) * Math.sin(tilt), w: Math.cos(h) * Math.cos(tilt) }, tone: 'floor' };
}
/** things on the crown: bay, x from and to, how high, z from and to */
const THINGS: readonly (readonly [number, number, number, number, number, number])[] = [
  [25, -3.2, 1.7, 2.5, -5.9, -5.75], [25, -3.05, -.85, .7, -7.05, -6.05], [25, .55, 1.6, .85, -7.05, -6.3], ...[27, 28, 29, 30, 31, 32, 33].map((b) => [b, -2.1, .2, .95, -6.8, -5.75] as const), ...CRATES.map(([x, e, top, z0, z1]) => [34, x - e, x + e, top, z0, z1] as const), [34, .05, 2.05, 2.2, -6.02, -5.8], [35, -2.42, .22, 1.01, -7.9, -7.05],
  ...BOILERS.map((b) => [b, -2.25, -.55, 2.3, -7.8, -6.1] as const), ...POSTS.map(([b]) => [b, -.48, -.32, 3, outOf(b) + .14, outOf(b) + .3] as const), ...LINEN.flatMap((b) => [-3.1, 1.4].flatMap((x) => [[b, x - .06, x + .06, 3, IN - .36, IN - .24], [b, x - .06, x + .06, 3, outOf(b) + .29, outOf(b) + .41]] as const)),
];
export function solids(): Solid[] {
  const out: Solid[] = [];
  for (const f of FRONTS) {
    const h = mouth(f)!, { bay, kind } = f; out.push(block(bay, -HALF, HALF, h[3], SKIN, -.3, 0)); if (kind === 'yard') out.push(block(bay, -HALF, h[0], 0, h[3], -.3, 0), block(bay, h[2], HALF, 0, h[3], -.3, 0)); else out.push(block(bay, -HALF, HALF, 0, h[3], -.3, 0));
    for (const [a, b, y, c, d] of ROOM_STANDS[bay] ?? []) out.push(block(bay, a, b, 0, y, c, d)); for (const [p, q, up] of rises(RAIL.x0 - .05, RAIL.x1 + .1)) out.push(block(bay, p, q, -1.1, 1.15 + up, RAIL.z - .06, RAIL.z + .06));
  }
  for (const bay of LOW) out.push(block(bay, -HALF, HALF, 4.7, SKIN + .12, -6.1, -.3));
  // the steps on to the landing, the landing, the steps out to the boards
  for (let i = 0; i < 4; i++) out.push(block(LAST + .5, -1.9 + i * .38, .02, -STEP / 2 - .2, -STEP / 2 + STEP * (i + 1) / 5, .1, 4.3, 'floor'));
  for (const [z0, z1] of [[2.1, 4.4], [-.4, 2.1], [-3, -.4], [IN, -3]] as const) out.push(block(LANDING, -half(z0), half(z0), -.3, .025, z0, z1, 'floor')); for (let i = 0; i < UP.many; i++) out.push(block(LANDING, -UP.x, UP.x, 0, H * (i + 1) / UP.many, UP.z0, UP.z1 + (UP.z0 - UP.z1) * i / UP.many, 'floor')); for (const q of [-1, 1]) out.push(block(LANDING, q < 0 ? -half(IN) : UP.x, q < 0 ? -UP.x : half(IN), 0, H, IN, IN + .5));
  for (const bay of CROWN) {
    const o = outOf(bay), n = 4; for (let i = 0; i < n; i++) { const z0 = o + (IN - o) * i / n, z1 = o + (IN - o) * (i + 1) / n, w = half((z0 + z1) / 2); out.push(block(bay, -w, w, H - .3, H, z0, z1, 'floor')); }
    if (STILTS[bay]) out.push(ramp(bay, Math.max(o, outOf(bay + 1)) + .05)); else if (bay < TOP) for (let i = 0; i < 4; i++) out.push(block(bay + .5, -1.9 + i * .38, .02, H - STEP / 2 - .2, H - STEP / 2 + STEP * (i + 1) / 5, Math.max(o, outOf(bay + 1)) + .05, IN, 'floor'));
    for (const r of runs(bay)) out.push(along(bay, r, 1.14)); if (STILTS[bay]) { for (const x of LEGS) out.push(block(bay, x - LEG.x, x + LEG.x, H, FOOT, LEG.z0, LEG.z1)); out.push(block(bay, -3.74, 3.74, FOOT, FOOT + STILTS[bay], -10.16, -5.7)); }
  }
  // (from the boxes one flew over the railing behind them, 14 m down into the hollow: rails.mjs saw no way to it, for they stand before it)
  out.push({ ...block(34, -half(IN), half(IN), H + 1, H + 9, IN + .02, IN + .14), edge: 1 });
  for (const [bay, a, b, y, c, d] of THINGS) out.push(block(bay, a, b, H, H + y, c, d));
  for (const { bay, x, y, z, turn, half: [hx, hz, high] } of bodies()) out.push(block(bay, x - hx, x + hx, y, y + high, z - hz, z + hz, 'wall', turn)); return out;
}
export const shapes: Shapes = () => {
  const b = new Block({ ground: H }), glow = { air: new Shape(), cold: new Shape(), tooth: new Shape(), eye: new Shape(), foot: new Shape() }, wards = new Shape(), light: Turned[] = [];
  street({ s: wards, glow }); crown(b);
  const stands = (bay: number, x: number, y0: number, y1: number, z0: number, z1: number): void => { const [px, y, pz] = on(bay, 0, (y0 + y1) / 2, (z0 + z1) / 2); light.push({ x: px, y, z: pz, hx: x, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, yaw: turnOf(bay) * RAD }); };
  for (const f of FRONTS) { stands(f.bay, HALF, mouth(f)![3], SKIN, -.3, 0); if (f.kind !== 'yard') stands(f.bay, HALF, 0, mouth(f)![3], -.3, 0); } for (const bay of LOW) stands(bay, HALF, 4.7, SKIN + .1, -6.1, -.3); for (const bay of CROWN) { stands(bay, half(-9), H - .3, H, outOf(bay), IN); if (STILTS[bay]) stands(bay, 3.74, FOOT, FOOT + STILTS[bay], -10.1, -5.7); }
  return { look: { shapes: { 'ring-above': wards, 'ring-crown': b.walls, 'ring-air': glow.air, 'ring-cold': glow.cold }, cloth: b.washing, goods: b.goods, green: b.leaves }, lamps: [...wards.lamps, ...b.walls.lamps], solids: light, at: AT, ground: { solids: solids() }, prints: [] };
};
export { FIRST };
