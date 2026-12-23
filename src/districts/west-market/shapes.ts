// West Market's shapes: all that is drawn and reckoned, without a picture, so that a worker can do it while he is still on the square
// (src/zone/city/shapes.ts). Three.js things, what moves and the zone are in look.ts.
import type { Solid } from '../../core/place';
import { streetShapes } from '../../look/street/look';
import type { Shapes } from '../../zone/city/shapes';
import { WEST, bridgeRails } from './bridge';
import { SHOPS, STOPS, byHand, paving } from './dressing';
import { endStops } from './end';
import { handStops } from './hands';
import { TOWER } from './made';
import { PLAN } from './plan';
import { room, roomBoxes } from './room';
import { HOUSES } from './stalls';
import { GATE, HOIST, ROAD, east, spot } from './where';

interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
const boxAt = ([x, y, z]: readonly number[], hx: number, hy: number, hz: number, turn: number): Flat => ({ x: x!, y: y! + hy, z: z!, hx, hy, hz, yaw: turn * Math.PI / 180 });
const stops = (q: Flat): Solid => { const { yaw, ...b } = q; return { tone: 'wall', ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }; };
/** what of ours one bumps into, stands on or hides behind */
export function solidsOf(): Flat[] {
  const out: Flat[] = [], tower = (x: number, y: number, z: number, hx: number, hy: number, hz: number): void => { const t = east(HOIST.s) * Math.PI / 180, c = spot(HOIST.s, HOIST.q); out.push(boxAt([c[0] + Math.cos(t) * x + Math.sin(t) * z, c[1] + y, c[2] - Math.sin(t) * x + Math.cos(t) * z], hx, hy, hz, east(HOIST.s))); };
  for (const [s, q, up, along, high, wide, more = 0] of STOPS) out.push(boxAt(spot(s, q, up), along, high, wide, east(s) + more));
  for (const [s, q, along, high] of SHOPS) out.push(boxAt(spot(s, q), along, high, 1.5, east(s)));
  for (const h of HOUSES) { const s = (h.from + h.to) / 2; out.push(boxAt(spot(s, h.q - h.deep / 2 + .1), (h.to - h.from) / 2, h.top / 2, h.deep / 2 - .1, east(s))); }
  for (const { at, half, turn } of handStops()) out.push(boxAt(at, half[0], half[1], half[2], turn));
  out.push(...roomBoxes());
  const h = TOWER.half; for (const x of [-h, h]) for (const z of [-h, h]) tower(x, 0, z, .08, TOWER.top / 2, .08);
  TOWER.decks.forEach((y, i) => { const last = i === TOWER.decks.length - 1; tower(last ? 0 : i % 2 ? h / 2 : -h / 2, y - .1, 0, last ? h : h / 2 + .1, .045, h + .1); });
  const t = GATE.turn * Math.PI / 180; for (const k of [-1, 1]) out.push(boxAt([GATE.at[0] + Math.cos(t) * 3.72 * k, GATE.at[1], GATE.at[2] - Math.sin(t) * 3.72 * k], .26, 2.6, .26, GATE.turn));
  for (const { at, half, turn } of bridgeRails(WEST)) out.push(boxAt(at, half[0], half[1], half[2], turn));
  for (const { at, half, turn } of endStops()) out.push(boxAt(at, half[0], half[1], half[2], turn));
  for (const f of PLAN.fronts) if (f.kind === 'rail') out.push({ ...boxAt([(f.left[0] + f.right[0]) / 2, ROAD, (f.left[1] + f.right[1]) / 2], Math.hypot(f.right[0] - f.left[0], f.right[1] - f.left[1]) / 2, .55, .05, 0), yaw: Math.atan2(-(f.right[1] - f.left[1]), f.right[0] - f.left[0]) });
  return out;
}
export const shapes: Shapes = () => {
  const { look, lamps, prints, solids } = streetShapes(PLAN, (b) => { byHand(b); room(b); }), own = solidsOf(); paving(look.wet);
  return { look, lamps, prints, solids: [...solids, ...own.filter((q) => q.hx * q.hz > .2)], ground: { solids: own.map(stops) } };
};
