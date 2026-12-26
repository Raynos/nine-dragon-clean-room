// D7, The Well, levels 4 to 6: the topmost ring street inside the main tower, 39 m under the square.
//
//   In the Drowned Market one lives beside still water and on Hum Street along a cliff. In The Well one lives up and down: whatever the street needs
//   hangs on ropes and passes the window, and everybody has an ear on Mrs Yiu's lift. (All that stands or happens here has to serve that sentence.)
//
//   Shape      a crooked bridge, trusses, huts and sails across the inside of a tower; a street round it under a terrace.
//   Moving     up and down: baskets, a chicken, a school bag, dinner. Along the street only from rope to rope.
//   Light      day from above that has come past everybody's washing; warm lamps under the terrace; below it gets dark.
//   Landmark   the lift's head: two trusses side by side and two great sheaves over the middle.
//   Trade      rope, and whatever hangs on it.
//   Runs it    Mrs Yiu, who has stood at the lift's lever for forty-two years.
//   Only here  a dial in the winch house that says where her lift is.
//   Sound      pulleys, a bell, somebody calling up a price.
import type { Card } from '../../zone/city/district';
import { STANDS as LOW_BRIDGE } from '../low-bridge/where';
import { HEN } from './hen-way';
import { BRACES, CLIMB, RAD, SOUTH, TALL, THROAT, TOP, on, toCity } from './where';

/** `turn`: 0 looks out to the houses, 180 in over the edge, 90 back to the south bridge, -90 on to the west */
const mark = (deg: number, r: number, turn: number, by = 0, y = 0.05) => ({ at: toCity(...on(deg, r, y, by)), facing: (deg + turn) * RAD });
export const card: Card = {
  // The enemies' floors are felt with this card (src/zone/city/bake.ts): whoever changes `box`, `covers`, `gone` or `unpainted` has them felt again
  // beside the porters' hoist up on the terrace
  climb: { name: 'the terrace', sign: { at: [-11.35, 216.1, 39.05], turn: 59 }, from: [-7.6, 211.05, 39.7], steps: [{ line: 'terrace' }], view: 'terrace', prize: 'terrace' },
  open: true, stops: { stop: 'The Well' }, /* over the rails of the tower lift's gangway (../tower-lift): he falls down the tower, and his umbrella opens */ leaps: [{ min: { x: -28, y: 210, z: 15 }, max: { x: -18, y: 214, z: 24.2 } }], id: 'the-well', number: 7, name: 'The Well', /* from the streets and terraces south of the square: it stands between */ /* (where a new player starts, on the square: painted and counted, 24 December 2026, not one of its pixels is in his first view. Waited for, these two cost him 3 of 15 s at 20 Mbit) */ later: [{ min: { x: -5, y: 249, z: 86 }, max: { x: 0, y: 253, z: 91 } }], unseen: [{ min: { x: -46, y: 250.2, z: 160 }, max: { x: 46, y: 263, z: 250 } }, /* and from the middle of the market's floor, whose edges hide all that lies under it: six views with it and without were the same */ { min: { x: -22, y: 225.5, z: 105 }, max: { x: 26, y: 230.5, z: 143 } }], box: { min: { x: -50, y: 176.5, z: -48 }, max: { x: 54, y: 228, z: 95.4 } }, covers: [TOP, SOUTH, THROAT, CLIMB, TALL], gone: BRACES, unpainted: [TOP, SOUTH, { min: { x: -1, y: 210, z: 82 }, max: { x: 33, y: 225.9, z: 104 } }],
  // (CLIMB is the stair's topmost flight: it ends in the Night Market's floor, and there the market's own `covers` begin)
  walk: [{ min: { x: -50, y: 209, z: -10 }, max: { x: 40, y: 226, z: 54 } }, { min: { x: 2, y: 209, z: 50 }, max: { x: 12, y: 218, z: 84 } }, { min: { x: 1, y: 209, z: 82 }, max: { x: 20.4, y: 226, z: 94.5 } }, /* the stair up from the low bridge, past two rings nobody has dressed */ ...(LOW_BRIDGE ? [{ min: { x: 0, y: 177, z: 0 }, max: { x: 38, y: 200, z: 41 } }, { min: { x: -33, y: 195, z: 2 }, max: { x: 6, y: 214, z: 41 } }] : [])],
  // the head of the stair on the Night Market's floor, and the deck in the west, which nobody has dressed yet: no district has that name, so it stays shut
  ways: [{ at: { x: 13.6, y: 226, z: 90.6 }, facing: -90 * RAD, wide: 2.4, high: 3, to: 'night-market' }, { at: { x: -49.4, y: 211, z: -0.7 }, facing: -90 * RAD, wide: 8, high: 3.4, to: 'the-well-west' }],
  spots: {
    /** where he gets up after he was beaten: on the deck, well away from the toll men, and he looks to the ring */ rise: { at: { x: 6.4, y: 211.05, z: 67.6 }, facing: Math.PI },
    /** where he comes in by the map, the post beside him towards the edge */ stop: mark(-1, 37, -90), street: mark(3, 37, -90), 'stair-head': { at: { x: 13, y: 226.05, z: 90.6 }, facing: 90 * RAD }, hall: { at: { x: 6, y: 211.05, z: 88 }, facing: 0 }, bridge: { at: { x: 6.9, y: 211.05, z: 74 }, facing: Math.PI }, 'west-end': mark(-97, 37, 90), crooked: { at: toCity(-2, 0.05, 16), facing: Math.PI }, terrace: mark(-31, 33.2, 180, 2.2, 5.45),
    // the noodle shop's counter; its edge is .13 m before the front
    noodles: mark(-5.8, 37.65, 0, 0.45), 'noodles-keeper': mark(-5.8, 39.45, 180, 0.45),
    // the roast counter in the hall at the deck's end; and the pots there, which want water
    tea: { at: toCity(6, 0.05, 88.85), facing: 0 }, 'tea-keeper': { at: toCity(6, 0.05, 90.4), facing: Math.PI }, kettle: { at: toCity(2.1, 0.05, 83.4), facing: -90 * RAD },
    /** for her clucking: it goes with her */ hen: { at: HEN.at, facing: 0 },
    // the rope chandler's: he sells whatever has fallen off a hook as well
    trader: mark(-15.7, 37.65, 0, 0.45), 'trader-keeper': mark(-15.7, 39.45, 180, 0.45),
    // for the winch house's story, and for a contract under the shrine; 2 m free round each
    story: mark(-37, 36.4, 0), contract: mark(-22.5, 37.1, 0), tap: mark(-65.4, 36.9, 0), rope: mark(-15.7, 37.4, 0),
    // the toll men's yard, 4 m free towards the street, their pen behind them; whoever is stronger than they; a rare one on the crooked bridge
    camp: mark(-84.4, 39, 180), elite: mark(-84.4, 42.6, 180), rare: { at: toCity(8, 0.05, 16.5), facing: Math.PI },
    // Mrs Yiu on her platform, and where he gets up after he lost to her: on the gangway, looking to it (lift.ts; the gate before it is in guards.ts)
    yiu: { at: toCity(0, 0.05, -2.7), facing: 0 }, 'yiu-in': { at: toCity(-4.6, 0.05, 9.7), facing: Math.atan2(4.8, -8) },
    'find 1': mark(-16.6, 45.5, -90), 'find 2': mark(-31, 36.9, 0, 5.4, 5.45),
    'find 3': { at: toCity(31, 0.05, 5.96), facing: Math.atan2(0.762, -0.647) }, 'find 4': { at: toCity(18, 3.8, 85), facing: 90 * RAD }, 'find 5': mark(-88, 44.5, 0), 'find 6': { at: toCity(7.9, 0.05, 68.4), facing: 90 * RAD }, view: mark(-28, 34, 180),
  },
};
