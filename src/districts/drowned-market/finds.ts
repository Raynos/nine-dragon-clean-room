// What there is to find in the Drowned Market, and where three cards are played. The places are the spots of card.ts (`find 1` and so on).
import type { Gambling } from '../../life/table-look';
import type { Finds } from '../../zone/finds';
import { card } from './card';
import { ROOFS, SLAB } from './hooks';
import { BRIDGE, RING, facing, round, toCity } from './where';

/** on the roof of a low house of the ring, `deep` metres behind its front */
const roof = ([deg, high]: readonly [number, number], deep: number) => { const [x, z] = round(deg + 1.7, RING.front + deep); return { on: { at: toCity(x, RING.y + high + SLAB + .05, z), facing: facing(deg + 180) } }; };
/** at that roof's front edge, clear of where his line sets him down (an iron with something on its landing is not offered), and the way he looks from there */
const view = ([deg, high]: readonly [number, number]) => { const [x, z] = round(deg + 2.5, RING.front + 1.6); return { on: { at: toCity(x, RING.y + high + SLAB + .05, z), facing: facing(deg + 180) }, from: facing(deg + 130), to: facing(deg + 230) }; };
/** on the lane's paving (lane.ts), in the hall's metres */
const lane = (x: number, z: number, deg: number) => ({ at: toCity(x, -.13, z), facing: facing(deg) });
/** deep in the recess between two of the hall's walls, its lid to the hall */
const recess = (deg: number) => { const [x, z] = round(deg, 38); return { at: toCity(x, 0, z), facing: facing(deg + 180) }; };
export const finds: Finds = {
  views: [{ id: 'bridge', name: 'The bridge', on: card.spots.view!, from: facing(BRIDGE.deg + 125), to: facing(BRIDGE.deg + 55), shows: 70, down: .3 },
    // where one comes round the corner of the lane, with the Drum and its fish before him
    { id: 'lane', name: 'The Drum', on: lane(55.5, 30, 200), from: facing(150), to: facing(230), shows: 60 },
    // from the high roof down into the whole hall, at the end of the hidden climb
    { id: 'far-roof', name: 'The whole hall', ...view(ROOFS.far), shows: 45, down: .5 }],
  // under the foot of the stair, in the water, where one comes down and has it behind him
  hidden: [{ id: 'stair', look: 'satchel', on: card.spots['find 1']!, holds: { pockets: 6 } },
    // behind a pillar of the hall, and by the flood gate
    { id: 'pillar', look: 'bundle', paint: 'red', on: card.spots['find 2']!, holds: { pockets: 6 } }, { id: 'flood-gate', look: 'kitbag', paint: 'olive', on: card.spots['find 3']!, holds: { base: 'roof-boots', grade: 2 } },
    // on the ring: at the back of the blind yard, at the shut stair, and in the passage to the bridge
    { id: 'yard', look: 'valise', paint: 'green', on: card.spots['find 4']!, holds: { pockets: 7 } }, { id: 'shut-stair', look: 'cane-case', on: card.spots['find 5']!, holds: { pockets: 6 } }, { id: 'passage', look: 'suitcase', paint: 'brown', on: card.spots['find 6']!, holds: { pockets: 5 } },
    // by his line: on the lowest roof, and on the high one across the hall
    { id: 'low-roof', look: 'parcels', ...roof(ROOFS.low, 3), holds: { pockets: 8 } }, { id: 'far-roof', look: 'iron-chest', ...roof(ROOFS.far, 4.2), holds: { base: 'plate-coat', grade: 3 } },
    // on the way to the Drum: behind the eel seller's cart, and in the gap before the wall stair, by the rock
    { id: 'eel-cart', look: 'bundle', paint: 'grey', on: lane(60.6, 26.9, 60), holds: { pockets: 6 } }, { id: 'gap', look: 'satchel', on: lane(-24.5, 64.2, -90), holds: { pockets: 6 } },
    // in the hall, at the back of a dark recess behind a stall
    { id: 'behind-a-stall', look: 'iron-chest', on: recess(343.1), holds: { pockets: 8 } }],
};
/** in the blind yard across the ring from the bridge, dry under its net: the open side, its +x, is to the street */
const YARD = -95.6, [x, z] = round(YARD, 35.2);
export const CARDS: Gambling = { spot: { id: 'yard cards', at: toCity(x, 38.83, z), turn: facing(YARD + 180) - Math.PI / 2, hangs: 3.3 }, game: 'cards', name: 'Three cards', word: 'Sit down and play cards', hat: 'opera-hat' };
