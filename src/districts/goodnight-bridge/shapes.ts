// Goodnight Bridge's shapes: all that is drawn and reckoned, without a picture, so that a worker can do it while he is still elsewhere
// (src/zone/city/shapes.ts). The giant screen, the art pieces and what the wind moves are in look.ts.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import { streetShapes } from '../../look/street/look';
import type { Shapes } from '../../zone/city/shapes';
import type { Soft } from '../../move/catches';
import { cart, cartStops, robe } from './cart';
import { coveredWay } from './covered';
import { edges, flatStops, flatsAway } from './edges';
import { home, homeStops } from './home';
import { lampStall, lampStops } from './lamps';
import { cloth, planBoard, planStop } from './cloths';
import { bars, deckStops, netFloors, nets, plates, railings } from './deck';
import { balsa, oak } from './furniture';
import { poles } from './blown';
import { gateGreens, gateHouse, gateStops, homesAround } from './gate';
import { GATES } from './high';
import { handStops } from './hands';
import { loft, loftStops } from './loft';
import { PLAN } from './plan';
import { stairFoot, stairStops } from './stair';
import { studio, studioStops } from './studio';
import { title } from './title';
import { west, westStops } from './west';
import { WEST_GATE } from './where';
import { p } from '../../look/things/make';

interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw?: number; edge?: 1 | -1 }
/** `phone`: the studio and the gate houses are drawn here too, for what is always there of them is only a light one (tall.ts) */
export function byHand(b: Block, phone = false): void { bars(b.walls); railings(b); nets(b.walls); poles(b.walls); (phone ? gateHouse : gateGreens)(b, GATES.bridge.house, GATES.bridge.seed, GATES.bridge.paint); gateHouse(b, WEST_GATE, 401, p('wood-planks', [.3, .62, .5], { grime: .6, wet: .35 }), true); loft(b); homesAround(b); west(b); stairFoot(b); studio(b, phone); coveredWay(b); flatsAway(b); lampStall(b); planBoard(b); cloth(b); home(b); cart(b); robe(b); title(b); }
/** what gives way: the nets, and furniture of balsa */
export const softsOf = (): Soft[] => [...netFloors().map((b, i): Soft => ({ ...b, id: `goodnight-bridge net ${i}`, kind: 'net' })), ...balsa()];
/** what of ours one bumps into, stands on or hides behind */
export const solidsOf = (): Flat[] => [...deckStops(), ...studioStops(), ...gateStops(), ...stairStops(), ...westStops(), ...flatStops(), ...lampStops(), ...cartStops(), ...planStop(), ...homeStops(), ...loftStops(), ...handStops().map(({ at: [x, y, z], half: [hx, hy, hz], turn }) => ({ x, y: y + hy, z, hx, hy, hz, yaw: turn * Math.PI / 180 }))];
export const stops = ({ yaw = 0, ...q }: Flat): Solid => ({ tone: 'wall', ...q, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
export const shapes: Shapes = ({ phone }) => { const { look, lamps, prints, solids } = streetShapes(PLAN, (b) => { byHand(b, phone); }), own = solidsOf(); plates(look.wet); return { look, lamps, prints, solids: [...solids, ...own.filter((q) => q.hx * q.hz > .2 && q.hy > .2).map((q) => ({ ...q, yaw: q.yaw ?? 0 }))], ground: { solids: [...own.map(stops), ...edges().map(stops), ...oak()] } }; };
