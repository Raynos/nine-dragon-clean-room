// The east's shapes: all of it stands still, so that a worker can draw it (src/zone/city/shapes.ts).
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { streetShapes } from '../../look/street/look';
import { p } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { bars, deckStops, plates, railings } from '../goodnight-bridge/deck';
import { overRails, type Edge } from '../goodnight-bridge/edges';
import { gateGreens, gateHouse } from '../goodnight-bridge/gate';
import { handStops } from '../goodnight-bridge/hands';
import { GATES } from '../goodnight-bridge/high';
import { backs } from '../goodnight-bridge/west';
import { DECK, MID } from '../goodnight-bridge/where';
import { cords } from '../west-market/dressing';
import { PLAN } from './plan';
import { PUT, STEP } from './props';
import { EASTERN, FROM, NOOK, OVER, RAILS, SLOT, TO } from './where';

interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw?: number; edge?: 1 | -1 }
const OCHRE: Paint = p('wood-planks', [.92, .62, .22], { grime: .6, wet: .35 }), PLANK: Paint = p('wood-planks', [.95, .7, .46], { grime: .65, wet: .3 }), CLOTH: Paint = p('wood-planks', [.5, .12, .1], { grime: .7 });
const by = (id: string) => EASTERN.find((h) => h.id === id)!;
/** three rows of planks on crates in the slot, along the railing, each a hand higher than the one before it: how far off the middle line, and how high one sits */
export const ROWS = [[8.75, .4], [7.85, .62], [6.95, .84]] as const;
const LONG = 1.25, ROW_X = SLOT.x0 + 1.5;
/** walls that no neighbour covers: of the slot, of the nook, and of whoever stands taller than the one beside him */
function sides(b: Block): void {
  const wall = (id: string, east: boolean, from: number, seed: number): void => { const h = by(id), a = MID + h.side * h.from, c = MID + h.side * h.to, lo = Math.min(a, c), hi = Math.max(a, c), x = east ? h.x1 + .02 : h.x0 - .02; facade(b, { left: [x, east ? hi : lo], right: [x, east ? lo : hi], from, top: h.top, seed, reach: .3, bare: true }); };
  wall('east s3', true, DECK + .1, 701); wall('east s2', true, by('east s3').top, 703); wall('east n6', true, DECK + .1, 705); wall('east n7', false, DECK + .1, 707); wall('east n3', false, by('east n2').top, 709);
  for (const [id, east, seed] of [['east s1', true, 711], ['east s2', false, 713], ['east s4', true, 715], ['east s5', false, 717], ['east n1', true, 719], ['east n2', false, 721], ['east n3', true, 723], ['east n4', false, 725], ['east s4', false, 727], ['east s5', true, 729], ['east s6', false, 731]] as const) wall(id, east, DECK + .1, seed);
}
/** `phone`: the gate house is drawn here too, for what is always there of it is only a light one (goodnight-bridge/tall.ts) */
export function byHand(b: Block, phone = false): void {
  const s = b.walls; bars(s, FROM, TO, [[45, 3.05], [59, 3.05], [59.4, -3.05]]); railings(b, RAILS, []); backs(b, EASTERN, 641); (phone ? gateHouse : gateGreens)(b, OVER, GATES.east.seed, GATES.east.paint); sides(b);
  // the seats for the show, and one lamp turned low, not to spoil it
  for (const [q, up] of ROWS) b.at([ROW_X, DECK, MID + q], 0, () => { s.box([-LONG, up - .05, -.15], [LONG, up, .15], PLANK, { bevel: .01 }); for (const e of [-1, 1]) s.box([e * (LONG - .3) - .2, 0, -.14], [e * (LONG - .3) + .2, up - .05, .14], OCHRE, { bevel: .015 }); s.box([-.7, up, -.16], [-.25, up + .035, .16], CLOTH, { bevel: .012 }); });
  s.lamp({ at: [SLOT.x1 - .5, DECK + 2.4, MID + 4.2], colour: [1, .66, .34], power: 22, reach: 6, kind: 'lamp' });
  // the light on the step
  s.lamp({ at: [STEP.x + 1.6, DECK + 2.9, MID + STEP.q + 1.7], colour: [1, .8, .52], power: 105, reach: 10, kind: 'lamp' });
  for (const [q, up, seed] of [[-4.4, 6.3, 21], [-6.2, 7.6, 27]] as const) b.draw('line', [NOOK.x0 + .1, DECK + up, MID + q], 0, { seed, to: [NOOK.x1 - NOOK.x0 - .2, .15, 0] });
  const cord = cords(s); for (const [a, c, y] of [[36, 38, 5.6], [47.5, 45.4, 5.4], [55.6, 57.8, 5.5], [74, 76.4, 5.6], [87, 84.6, 5.4], [98, 100, 5.4]] as const) cord([a, DECK + y, MID + 3.1], [c, DECK + y, MID - 3.1], 4, .6, 2);
}
/** the homes are the city's own bodies; ours are the feet of the house over the street, the railings and the seats */
export const solidsOf = (): Flat[] => [
  ...handStops(PUT).map(({ at: [x, y, z], half: [hx, hy, hz], turn }) => ({ x, y: y + hy, z, hx, hy, hz, yaw: turn * Math.PI / 180 })),
  ...deckStops(RAILS, [], []), ...[-1, 1].flatMap((k) => [-1, 1].map((e) => ({ x: OVER.x + e * (OVER.half + .1), y: DECK + 3.2, z: MID + k * (OVER.from - .12), hx: .26, hy: 3.2, hz: .26 }))),
  ...ROWS.map(([q, up]) => ({ x: ROW_X, y: DECK + up / 2, z: MID + q, hx: LONG, hy: up / 2, hz: .15 })),
];
export const edges = (): Edge[] => overRails(RAILS, []);
export const solid = ({ yaw = 0, ...q }: Flat): Solid => ({ tone: 'wall', ...q, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
export const shapes: Shapes = ({ phone }) => { const { look, lamps, prints, solids } = streetShapes(PLAN, (b) => { byHand(b, phone); }), own = solidsOf(); plates(look.wet, FROM, TO); return { look, lamps, prints, solids: [...solids, ...own.filter((q) => q.hx * q.hz > .2 && q.hy > .2).map((q) => ({ ...q, yaw: q.yaw ?? 0 }))], ground: { solids: [...own.map(solid), ...edges().map(solid)] } }; };
