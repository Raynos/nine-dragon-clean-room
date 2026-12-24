// D18, Kite Roofs, levels 16 to 18: Siu's kite crews, on the lip of the east cliff.
//
//   shape      a saw of low roofs at three heights behind a street on the cliff's lip, the wind engine at one end, a red bridge over it all
//   moves      through the air. The wind comes up over the cliff and out of the lanes, and an umbrella goes UP in it
//   light      open sky, sun on tile and paper; after dark one lamp to a roof
//   landmark   engine 4 on the engine house, and the kites, one over every rising wind
//   trade      kites, string and paste
//   runs it    Siu, twenty
//   only here  one crosses the whole place without touching the ground
//   sounds     paper, string humming, the engine's blades
//   not here   neon, crowds, traffic
//   next to    The Four Towers, Cloud Gardens (from x 205 on), and the street under the kite ridge
import { GATE, STANDS as ROUND } from '../bell-round/where';
import type { Card } from '../../zone/city/district';
import { FOOT } from '../cloud-gardens/climb';
import { HEAD } from '../kite-stair/where';
import { ROOFTOPS } from './ridge';
import { CLIMB, ENGINE, FOLDS, GABLES, HALL, PAINTED, STREET, TAILOR, TEA, TOWER, VANE, middle, on } from './where';

const street = (z: number, turn: number, off = 0) => on(middle(z) + off, STREET, z, turn), SOUTH = 0, EAST = 90, NORTH = 180, WEST = 270;
/** the lamps on the ridge burn until that mission is done, and never after it (ridge-lights.ts) */
export const RIDGE_LAMPS = { until: 'm16' } as const;
export const card: Card = {
  id: 'kite-roofs', number: 18, name: 'Kite Roofs',
  box: { min: { x: 158.5, y: 388, z: -228 }, max: { x: 205.5, y: 446, z: -97.5 } },
  walk: [{ min: { x: 161, y: 389.5, z: -179.4 }, max: { x: 205, y: 446, z: -98 } }, /* (the ridge: only up there, over its nets) */ { min: { x: 169.5, y: 416, z: -227.5 }, max: { x: 196, y: 446, z: -179 } }, /* (the riggers' climb on the tower's east wall, and round its corner: riggers.ts) */ { min: { x: 158.5, y: 394, z: -199.6 }, max: { x: 167, y: 446, z: -176 } }],
  ways: [
    // the street goes on along the lip in the north; and the gardeners' stair climbs from the back lane into the gardens (theirs: cloud-gardens/climb.ts)
    { ...street(-178.6, NORTH), wide: 8, high: 4, over: 8, to: 'kite-makers' },
    // (the street's south end is none: it stops over the drop, behind a rope)
    // (nor is the red bridge, which is the gardens'; the lanes end at a cane fence, and in it is the gate to the bell makers)
    ...(ROUND ? [{ at: { x: GATE.x, y: 395, z: GATE.z }, facing: Math.PI / 2, wide: GATE.wide, high: 3.2, to: 'bell-round' }] : []),
    { at: FOOT, facing: 0, wide: 1.2, high: 2.4, to: 'cloud-gardens' },
    // and the public stair comes up the cliff from the Four Towers, behind the street's southern end
    { at: { x: HEAD.x, y: HEAD.y, z: HEAD.z }, facing: HEAD.facing, wide: HEAD.wide, high: 2.6, over: 3, to: 'kite-stair' },
  ],
  // the fourteen houses with their plain roofs, the street's slabs and what is painted on both, and the stair to the red bridge
  covers: [FOLDS, CLIMB, TOWER, VANE, { min: { x: HALL.x - 5.7, y: 394.9, z: HALL.z - 5.2 }, max: { x: HALL.x + 5.7, y: 419.35, z: HALL.z + 5.3 } }, { min: { x: 174.6, y: 391, z: -170.2 }, max: { x: 205, y: 416.5, z: -98.2 } }, { min: { x: 163, y: 394.2, z: -180 }, max: { x: 186, y: 397.4, z: -96.8 } }],
  gone: [...GABLES, ROOFTOPS], unpainted: [...PAINTED, /* (seven thin walls of the city's under the engine hall that nobody sees) */ { min: { x: 175.6, y: 396.4, z: -179.4 }, max: { x: 177, y: 396.8, z: -171 } }],
  // here one is meant to leap: off the lip into the net and the wind, from roof to roof, off the engine's slab and the bridge. Where that would be the end of him,
  // solid.ts holds him itself. Only the folding stair is left out: over its railings there is nothing but the street
  leaps: [{ min: { x: 160, y: 387, z: -229 }, max: { x: 206, y: 447, z: FOLDS.min.z } }, { min: { x: 160, y: 387, z: FOLDS.max.z }, max: { x: 206, y: 447, z: -97 } }, { min: { x: 160, y: 387, z: FOLDS.min.z }, max: { x: FOLDS.min.x, y: 447, z: FOLDS.max.z } }, { min: { x: FOLDS.max.x, y: 387, z: FOLDS.min.z }, max: { x: 206, y: 447, z: FOLDS.max.z } }],
  open: true, stops: { stop: 'Kite Roofs' },
  spots: {
    rise: street(-150, NORTH, .6), stop: street(-163.6, SOUTH, 2.1), lip: street(-157, WEST, -1.6), court: on(188, 395, -147, EAST), lane: on(184, 395, -110.2, EAST), top: on(ENGINE.x, ENGINE.deck, ENGINE.z + 1.6, SOUTH),
    /** he drinks here, and she who makes it stands behind the counter (src/zone/open/food.ts) */ tea: on(TEA.x - 1.1, STREET, TEA.z, EAST), 'tea-keeper': on(TEA.x + .5, STREET, TEA.z, WEST),
    /** and here he has his coat dyed, at the shop of the kites' cloth (src/zone/open/clothes.ts) */ tailor: on(TAILOR.x - 1.1, STREET, TAILOR.z, EAST), 'tailor-keeper': on(TAILOR.x + .5, STREET, TAILOR.z, WEST), end: street(-104, NORTH), yard: on(188.4, 395, -128.4, SOUTH),
  },
};
