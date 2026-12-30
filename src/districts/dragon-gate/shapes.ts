// The square's shapes: all that is drawn and reckoned, without a picture, so that a worker can do it while he is still in the market
// (src/zone/city/shapes.ts). Three.js things, signs, what moves and the zone are in look.ts.
import { Shape, type CanopyPanel } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import { pools } from '../../look/street/pools';
import type { Shapes } from '../../zone/city/shapes';
import { EAST, bridgeRails, bridgeRest, drawBridge } from '../west-market/bridge';
import { artStops } from './art';
import { eaves } from './eaves';
import { frontLights, lives } from './lives';
import { hallShade } from './hall';
import { opening } from './opening';
import { across } from './across';
import { DECK, FLOOR, PLAN, TEMPLE } from './plan';
import { setProbes } from './glass';
import { propStops } from './props';
import { roofs, roofStops } from './roofs';
import { guards } from './rim';
import { rooms, roomStops } from './rooms';
import { openRooms, openShade, openStops } from './rooms-open';
import { south } from './south';
import { edges, houses, middle, neck, paving, stops } from './square';
import { gate, temple } from './temple';

const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number } => ({ x, y, z, hx, hy, hz, yaw: 0 }), { x, z, low, floor, high, upper } = TEMPLE;
// what stands in the way of light: the deck itself, the temple with its roofs, the posts
export const SQUARE_SOLIDS = [box((DECK[0] - 9) / 2, FLOOR - .5, 114, (-9 - DECK[0]) / 2, .5, 31), box((DECK[1] + 11) / 2, FLOOR - .5, 114, (DECK[1] - 11) / 2, .5, 31), box(1, FLOOR - .5, 93.4, 10, .5, 10.6), box(1, FLOOR - .5, 134.6, 10, .5, 10.6), ...hallShade, box(x, low + .4, z, 10, .3, 6.5), box(x, (floor + high) / 2, z, upper[0], (high - floor) / 2, upper[1]), box(x, high + .7, z, 7.6, .5, 4.8),
  ...[[-9.8, 114, .8, 11.6], [11.8, 114, .8, 11.6], [1, 103.2, 10, .8], [1, 124.8, 10, .8]].map(([cx, cz, hx, hz]) => box(cx!, 239.7, cz!, hx!, 7.5, hz!))];

export const shapes: Shapes = ({ phone }) => {
  const near = new Shape(), shirts = across(), panels: CanopyPanel[] = [];
  const { look, solids, lamps, prints, roofs: kit, hung } = streetShapes(PLAN, (b) => { opening(b); neck(b); edges(b); south(b); houses(b); lives(b); temple(b, near); frontLights(b); gate(b); middle(b); roofs(b); rooms(b); openRooms(b, phone, near); drawBridge(b, EAST); bridgeRest(b); }, panels); paving(look.wet);
  setProbes(look.shapes[PLAN.id]!.panes);
  const rails = bridgeRails(EAST).map(({ at, half, turn }) => { const yaw = turn * Math.PI / 180; return { tone: 'wall' as const, x: at[0], y: at[1] + half[1], z: at[2], hx: half[0], hy: half[1], hz: half[2], rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }; });
  return { look: { ...look, near }, kept: { shirts }, lamps: pools(PLAN, lamps), prints, solids: [...solids, ...SQUARE_SOLIDS, ...openShade()], ground: { solids: [...stops(), ...roofStops(kit), ...roomStops(), ...openStops(), ...propStops(), ...artStops(), ...rails, ...guards(), ...eaves(hung, panels)] } };
};
