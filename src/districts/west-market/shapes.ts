// West Market's shapes: all that is drawn and reckoned, without a picture, so that a worker can do it while he is still on the square
// (src/zone/city/shapes.ts). Three.js things, what moves and the zone are in look.ts.
import type { Solid } from '../../core/place';
import { Shape, type Lamp } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { Shapes } from '../../zone/city/shapes';
import { withRooms } from '../../zone/city/district';
import { KITCHENS } from './kitchens';
import { WEST, bridgeRails } from './bridge';
import { SHADES, SHOPS, STOPS, UNDER, byHand, paving } from './dressing';
import { endStops } from './end';
import { handStops } from './hands';
import { TOWER } from './made';
import { PLAN, YARD_HOUSES } from './plan';
import { room, roomBoxes } from './room';
import { HOUSES } from './stalls';
import { GATE, HOIST, ROAD, east, spot } from './where';

interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; inside?: true }
const boxAt = ([x, y, z]: readonly number[], hx: number, hy: number, hz: number, turn: number): Flat => ({ x: x!, y: y! + hy, z: z!, hx, hy, hz, yaw: turn * Math.PI / 180 });
const stops = (q: Flat): Solid => { const { yaw, ...b } = q; return { tone: 'wall', ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }; };
/** The shops' lamps, which laid the whole row in one orange: half as strong, and the nearest to a dark shade hangs under it, cool */
function shaded(lamps: readonly Lamp[]): Lamp[] {
  const under = new Map<Lamp, readonly number[]>(); for (const [s, q] of SHADES) { const at = spot(s, q, 2.2), far = (l: Lamp): number => Math.hypot(l.at[0] - at[0], l.at[2] - at[2]), l = lamps.filter((x) => x.kind === 'room' && x.power === 32 && !under.has(x)).sort((a, b) => far(a) - far(b))[0]; if (l && far(l) < 4) under.set(l, at); }
  return lamps.map((l) => { const at = under.get(l); return at ? { ...l, at: [at[0]!, at[1]!, at[2]!], colour: [.56, .9, .8], power: 26, reach: 5 } : l.kind === 'room' && l.power === 32 ? { ...l, power: 18 } : /* (on white tiles, and the lens stands in the shop when he turns his back to it) */ l.kind === 'room' && l.power === 34 && l.colour[2] > .9 ? { ...l, power: 15 } : l; });
}
/** what of ours one bumps into, stands on or hides behind */
export function solidsOf(): Flat[] {
  const out: Flat[] = [], tower = (x: number, y: number, z: number, hx: number, hy: number, hz: number): void => { const t = east(HOIST.s) * Math.PI / 180, c = spot(HOIST.s, HOIST.q); out.push(boxAt([c[0] + Math.cos(t) * x + Math.sin(t) * z, c[1] + y, c[2] - Math.sin(t) * x + Math.cos(t) * z], hx, hy, hz, east(HOIST.s))); };
  for (const [s, q, up, along, high, wide, more = 0] of STOPS) out.push(boxAt(spot(s, q, up), along, high, wide, east(s) + more));
  for (const [s, q, along, high] of SHOPS) out.push(boxAt(spot(s, q), along, high, 1.5, east(s)));
  for (const h of HOUSES) { const s = (h.from + h.to) / 2; out.push(boxAt(spot(s, h.q - h.deep / 2 + .1), (h.to - h.from) / 2, h.top / 2, h.deep / 2 - .1, east(s))); }
  for (const { at, half, turn } of handStops()) out.push(boxAt(at, half[0], half[1], half[2], turn));
  out.push(...roomBoxes());
  for (const [i, kitchen] of KITCHENS.entries()) {
    for (const { x, y, z, hx, hy, hz, rot } of kitchen.solids)
      out.push({ x, y, z, hx, hy, hz, yaw: rot ? 2 * Math.atan2(rot.y, rot.w) : 0, inside: true });
    // Leave the roof at its old height. The clear room takes only the bottom storey.
    const b = kitchen.cut.box, lid = b.y + b.hy, roof = YARD_HOUSES[i]!.top;
    out.push({ x: b.x, y: (lid + roof) / 2, z: b.z, hx: b.hx, hy: (roof - lid) / 2, hz: b.hz, yaw: kitchen.turn * Math.PI / 180 });
  }
  const h = TOWER.half; for (const x of [-h, h]) for (const z of [-h, h]) tower(x, 0, z, .08, TOWER.top / 2, .08);
  TOWER.decks.forEach((y, i) => { const last = i === TOWER.decks.length - 1; tower(last ? 0 : i % 2 ? h / 2 : -h / 2, y - .1, 0, last ? h : h / 2 + .1, .045, h + .1); });
  const t = GATE.turn * Math.PI / 180; for (const k of [-1, 1]) out.push(boxAt([GATE.at[0] + Math.cos(t) * 3.72 * k, GATE.at[1], GATE.at[2] - Math.sin(t) * 3.72 * k], .26, 2.6, .26, GATE.turn));
  for (const { at, half, turn } of bridgeRails(WEST)) out.push(boxAt(at, half[0], half[1], half[2], turn));
  for (const { at, half, turn } of endStops()) out.push(boxAt(at, half[0], half[1], half[2], turn));
  for (const f of PLAN.fronts) if (f.kind === 'rail') out.push({ ...boxAt([(f.left[0] + f.right[0]) / 2, ROAD, (f.left[1] + f.right[1]) / 2], Math.hypot(f.right[0] - f.left[0], f.right[1] - f.left[1]) / 2, .55, .05, 0), yaw: Math.atan2(-(f.right[1] - f.left[1]), f.right[0] - f.left[0]) });
  return out;
}
export const shapes: Shapes = ({ phone }) => {
  const near = new Shape();
  const { look, lamps, prints, solids } = streetShapes(PLAN, b => {
    byHand(b); room(b);
    for (const q of KITCHENS) q.draw(b.walls, phone, near);
  });
  const own = solidsOf();
  paving(look.wet);
  // The street kit supplies full blocks for shading even at a through door.
  // Cut those and the lens once, leaving the real interior walls and ceiling.
  const cut = withRooms({ look, solids }, KITCHENS.map(q => q.cut));
  return {
    look: { ...cut.look, near }, lamps: shaded(lamps), prints,
    solids: [...cut.solids, ...own.filter(q => !q.inside && q.hx * q.hz > .2), ...KITCHENS.flatMap(q => q.shade)],
    ground: { solids: [...own.map(stops), ...UNDER.map(([s, q, along, out]) => ({ ...stops(boxAt(spot(s, q, -.4), along, .2, out, east(s))), tone: 'floor' as const }))] },
  };
};
