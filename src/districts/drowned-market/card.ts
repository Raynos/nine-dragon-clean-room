// D5, Drowned Market, levels 4 to 6: Madam Rain's flooded hall at the foot of the Drum.
//
//   Shape      a drum. A round tower, 90 m across, that stands in black water.
//   Moving     down and round: two stairs, duckboards, a boat. Whoever stands still hears more than he sees.
//   Light      nearly dark. Lamps at the height of a knee: the water is lit, and nothing above a belt.
//   Landmark   the broken noodle sign, turquoise and pink.
//   Trade      what comes out of the water: eels and shellfish in tanks, and what divers bring up.
//   Runs it    Madam Rain, market singer. The company cut her hall's lights, and she stayed.
//   Only here  a boat that never bumps the piers, and the boatwoman who poles it.
//   Sound      single drops, a pole on brick, a voice from no direction.
import type { Card } from '../../zone/city/district';
import { ROOFS } from './hooks';
import { BOARDS, BRIDGE, CLIMB, DRAWN, EAST, FOOT, GHOSTS, HALL_AIR, HEAD, LANE, OUTSIDE, RING, TURN, facing, round, toCity } from './where';

const mark = (x: number, y: number, z: number, deg: number) => ({ at: toCity(x, y + 0.05, z), facing: facing(deg) });
/** by hall degrees and metres from the middle; `turn` 0 looks out from the middle, 180 in */
const at = (y: number, deg: number, r: number, turn: number) => { const [x, z] = round(deg, r); return mark(x, y, z, deg + turn); };
/** a point of ring 1 or over it: hall degrees, metres from the middle, metres over its floor */
const ring = (deg: number, r: number, up: number): [number, number, number] => { const [x, z] = round(deg, r), p = toCity(x, RING.y + up, z); return [p.x, p.y, p.z]; };
const [FAR, HIGH] = ROOFS.far;
export const card: Card = {
  id: 'drowned-market', number: 5, name: 'Drowned Market', box: { min: { ...FOOT.min, z: LANE[0].min.z }, max: { x: CLIMB.max.x, y: FOOT.max.y, z: LANE[1].max.z } }, covers: [FOOT, EAST, CLIMB, ...DRAWN], gone: BOARDS, unpainted: [HALL_AIR, ...GHOSTS],
  open: true,
  // from the ring up on the high roof across the hall from the bridge
  climb: { name: 'the roof across the hall', sign: { at: ring(FAR - 4.1, RING.front - .14, 6.6), turn: FAR + TURN + 180 }, from: ring(FAR, 26, 0), steps: [{ line: 'far-roof' }], view: 'far-roof', prize: 'far-roof' },
  // Hall, ring 1 and the bridge; and the lane outside on the gorge's floor, from the bank round the Drum to the foot of the stairs in the north. The stairs up to ring 2 and the hall's arches are barred by the look itself
  walk: [{ min: { x: 74, y: 63, z: 94 }, max: { x: 166, y: 119, z: 186 } }, EAST, HEAD, ...OUTSIDE], stops: { stop: 'Drowned Market' },
  // over the bridge and the wall stair's head to Sparrow Town's stairs; from the lane to the bank at their foot; and the lane's northern end, where the stair up to Red Door isn't built
  ways: [{ at: { x: 190.2, y: 104, z: 175.9 }, facing: 0, wide: 5, high: 3.4, to: 'sparrow-town-steps' }, { at: { x: 188, y: 64, z: 181 }, facing: Math.PI / 2, wide: 5, high: 3.2, over: 5, to: 'market-bank' },
    /* (its foot is 5 m wide and begins at x 125.6; the shutter goes on to the house in the rock, or he runs round its end) */ { at: { x: 128.44, y: 64, z: 43.73 }, facing: Math.atan2(-3.3, -3.8), wide: 9.6, high: 3.4, over: 5, to: 'stair-below-red-door' },
    /* (and from its right end to the corner of the arcade: past the stair's wall he came to where nothing is open, and was set back) */ { at: { x: 133.45, y: 64, z: 42.4 }, facing: Math.atan2(.792, -.61), wide: 5, high: 3.4, over: 5, to: 'behind-the-stair' },
    /* (the lane's western end, past the drum: the low road from Riverside) */ { at: { x: 104, y: 64, z: 86 }, facing: -Math.PI / 2, wide: 11, high: 3.4, over: 5, to: 'low-road-east' }],
  // Hall degrees and metres from the middle. Ring 1 is walked at 25 to 29 m; whoever looks out from the middle has the shops before him
  spots: {
    // where one arrives; the shop, the place to eat, the givers of a story and of two contracts, each with 2 m round it
    /* (he looks along the ring and its shops) */ stop: mark(-5.2, 38.8, 27, -90), shop: at(38.8, 16.9, 38.9, 0), 'shop-keeper': at(38.8, 16.9, 40.85, 180), noodles: at(38.8, 5.6, 38.9, 0), 'noodles-keeper': at(38.8, 5.6, 40.85, 180), story: at(38.8, -28.1, 28.9, 180), contract: at(38.8, 84.4, 28.9, 180), 'contract 2': at(38.8, -84.4, 28.9, 180),
    // two camps with 4 m free, a patrol's two ends, an elite and a rare one. The hall's middle is Madam Rain's in mission 4, and a camp's after it
    'camp ring': at(38.8, 62, 27.4, 0), 'camp hall': at(0, 0, 3, 180), patrol: at(38.8, 150, 27, 90), 'patrol-end': at(38.8, -150, 27, -90), elite: at(38.8, -122, 27.2, 180), rare: at(0, 230, 25.5, 0),
    // without a fight: the boat, and eels to be caught between two stalls; a place to look from
    eels: at(0, 73, 26, 0), view: at(38.8, BRIDGE.deg, BRIDGE.r, 90),
    // six finds: under the stair, behind a pillar, by a flood gate, at the back of a blind bay, at a shut stair, in the bridge's passage
    'find 1': at(0, 168, 26.4, 0), 'find 2': at(0, 105, 20.6, 0), 'find 3': at(0, 61.9, 40.5, 0), 'find 4': at(38.8, -97.5, 39.8, 0), 'find 5': at(38.8, 132.5, 25.4, 180), 'find 6': at(38.8, -7.6, 40.5, 0),
    bridge: mark(-6.2, 38.8, 63.2, 174.4), 'ring-street': mark(-5.2, 38.8, 27, -90), 'ring-stair': mark(-7.4, 38.8, 26.4, 200), hall: mark(0, 0, 9.4, 180), 'noodle-bar': mark(0, 0, -11.6, 180), 'stair-east': mark(0, 0, 19.4, 180), 'stair-west': mark(0, 0, -20.4, 0), boat: mark(5.6, 0, 22.6, 100),
  },
};
