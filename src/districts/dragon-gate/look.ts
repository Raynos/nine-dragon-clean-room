// The square's look for the city (src/zone/city/district.ts): fetched when he is within 90 m of it.
import type { Looks } from '../../zone/city/district';
import type { Ground } from '../../zone/grounds';
import { artStops, artThings } from './art';
import { card } from './card';
import { streetLook } from '../../look/street/look';
import { DECK, FLOOR, PLAN, TEMPLE } from './plan';
import { opening } from './opening';
import { roofs, roofStops, roofThings } from './roofs';
import { hallStands } from './stairway';
import { edges, houses, middle, neck, paving, stops } from './square';
import { DICE, south } from './south';
import { trouble } from './trouble';
import { gate, temple } from './temple';
import { finds } from './finds';
import { props, propStops } from './props';
import { board, jobs } from './work';
import { EAST, bridgeRails, bridgeRest, drawBridge } from '../west-market/bridge';

const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number } => ({ x, y, z, hx, hy, hz, yaw: 0 }), { x, z, hall, low, floor, high, upper } = TEMPLE;
// what stands in the way of light: the deck itself, the temple with its roofs, the posts
export const SQUARE_SOLIDS = [box((DECK[0] - 9) / 2, FLOOR - .5, 114, (-9 - DECK[0]) / 2, .5, 31), box((DECK[1] + 11) / 2, FLOOR - .5, 114, (DECK[1] - 11) / 2, .5, 31), box(1, FLOOR - .5, 93.4, 10, .5, 10.6), box(1, FLOOR - .5, 134.6, 10, .5, 10.6), box(x, (FLOOR + low) / 2, z, hall[0], (low - FLOOR) / 2, hall[1]), box(x, low + .4, z, 10, .3, 6.5), box(x, (floor + high) / 2, z, upper[0], (high - floor) / 2, upper[1]), box(x, high + .7, z, 7.6, .5, 4.8),
  ...[[-9.8, 114, .8, 11.6], [11.8, 114, .8, 11.6], [1, 103.2, 10, .8], [1, 124.8, 10, .8]].map(([cx, cz, hx, hz]) => box(cx!, 239.7, cz!, hx!, 7.5, hz!))];

/** a place of peace: no camps, no head. Its work leads elsewhere (work.ts). Shops, food and contracts begin where there is a zone (src/zone/open) */
const ZONE: Ground = { id: card.id, name: card.name, levels: [1, 3], camps: [], jobs, board, rares: [], spots: card.spots, finds, keepers: ['smith', 'noodles', 'tea', 'tailor'],
  // (until the market's hall stands in the city under the opening, its door is another place: a word at the head of the stair)
  ways: hallStands() ? [] : [{ id: 'to-night-market', from: 'stair', name: 'Night Market', to: 'night-market', spot: 'stair' }], trouble,
  tables: [{ spot: DICE, game: 'dice', name: 'Dice table', word: 'Sit down and play dice', hat: 'opera-hat' }] };

export const load = async (): Promise<Looks> => {
  const { look, solids, lamps, things, roofs: kit } = streetLook(PLAN, (b) => { opening(b); neck(b); edges(b); south(b); houses(b); temple(b); gate(b); middle(b); roofs(b); drawBridge(b, EAST); bridgeRest(b); }); paving(look.wet); const { things: pieces, draw } = await props();
  return { look, things: [...things, ...await roofThings(), ...pieces, ...await artThings()], lamps, solids: [...solids, ...SQUARE_SOLIDS], ground: { solids: [...stops(), ...roofStops(kit), ...propStops(), ...artStops(), ...bridgeRails(EAST).map(({ at, half, turn }) => { const yaw = turn * Math.PI / 180; return { tone: 'wall' as const, x: at[0], y: at[1] + half[1], z: at[2], hx: half[0], hy: half[1], hz: half[2], rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }; })] }, zone: ZONE, draw: (_, eye) => { draw(eye); } };
};
