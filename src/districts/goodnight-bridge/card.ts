// D22, Goodnight Bridge, levels 19 and 20: Tsui, who has planned every fight of the show for twenty years.
//
//   Shape      the back of a steel arch, 20 m wide, 88 m over the start square. Nothing beside it and nothing under it.
//   Moving     from shelter to shelter: through the red gate house, over a gap without a house, into a low hall between steel fins, and round
//              behind the stalls along the outer edge.
//   Light      from below. Shing's giant screen hangs under the edge on the square's side and shines up on railings, bellies and washing.
//   Landmark   the lit studio with its round office, over the hall. One sees it from the square.
//   Trade      what the show needs: furniture, wigs, masks, painted cloth, lamps. And seats, cushions and tea for who comes to see it.
//   Runs it    Tsui, 49, knee pads, a pencil behind her ear. She knows what he will do before he does it.
//   People     joiners, wig makers, painters, lamp hands; actors on their break; whoever lives in the homes on the bridge.
//   Trouble    strong and practised. He may come early, the map warns him.
//   Only here  half of the furniture is balsa and half is oak, painted the same. One breaks in a fight, the other holds him.
//   Sound      wind over an open edge, the deck's hum, the show from below, a saw.
import type { Card } from '../../zone/city/district';
import type { Mark } from '../../../pages/one/types';
import { LOFT_CARVED, LOFT_GONE, loftSpots } from './loft-where';
import { COVERED, DECK, DRAWN, EAST, MID, NET, NETS, SQUARE, TO, WARD, WARDS, WEST, spot } from './where';
const RAD = Math.PI / 180, mark = (x: number, q: number, turn: number): Mark => { const [a, y, z] = spot(x, q, .05); return { at: { x: a, y, z }, facing: turn * RAD }; };
export const card: Card = {
  id: 'goodnight-bridge', number: 22, name: 'Goodnight Bridge',
  box: { min: { x: DRAWN - .4, y: 300, z: COVERED.z0 }, max: { x: 56, y: 392, z: -46 } },
  walk: [{ min: { x: DRAWN + .5, y: DECK - 2, z: MID - NET.out - .3 }, max: { x: TO + .4, y: 362, z: MID + NET.out + .3 } }, { min: { x: COVERED.x0, y: DECK - 1, z: -109.2 }, max: { x: COVERED.x1, y: DECK + 3.4, z: -70 } }],
  ways: [
    // past the plain gate house the bridge is bare: no folder has that name. In the east, past the painted flats, it goes on
    { ...mark(DRAWN + .8, 0, WEST), wide: 6.7, high: 6.4, to: 'goodnight-bridge-west' }, { ...mark(TO + .1, 0, EAST), wide: 20, high: 5.2, over: 8, to: 'goodnight-bridge-east' },
    { ...mark(-3.7, -109 - MID, WARD), wide: 6, high: 3.6, to: 'white-wards' },
  ],
  // the plain gate house, the homes beside it, stalls, frames and studio, and the covered way's walls and roof. The decks stay the city's
  covers: [{ min: { x: -109.2, y: DECK - .1, z: -71.7 }, max: { x: -48.4, y: 368, z: -50 } }, { min: { x: -34.6, y: DECK - .1, z: -70.6 }, max: { x: 34.5, y: 392, z: -50.6 } }, { min: { x: -6.7, y: DECK - .1, z: -107.6 }, max: { x: -1.1, y: DECK + 4, z: -70.9 } }],
  // one low house in the west, whose place is the yard, and the bare beam over the street, whose place is the plank way. (The floors are felt anew)
  // and the low house at the gap, which is hollow now: a room (home.ts). All three wide, for a piece is measured by half its diagonal: with too tight a box it is
  // no longer drawn, and still stands there, solid
  // and in the west the plain gate house's south foot with the storey over the street: Tsui's loft
  carved: LOFT_CARVED, gone: [...LOFT_GONE, { min: { x: -59.4, y: DECK - .1, z: MID + .5 }, max: { x: -47.5, y: 344.45, z: MID + 12.3 } }, { min: { x: -91.9, y: DECK - .1, z: -73.4 }, max: { x: -80, y: 344.45, z: -61.4 } }, { min: { x: -84.2, y: 344.1, z: -65.6 }, max: { x: -75.1, y: 345.3, z: -56.4 } }],
  // the bare city's stalls, beams and signs would stand among ours, some of them in the way
  unpainted: [{ min: { x: DRAWN, y: DECK - .3, z: -72 }, max: { x: TO + .5, y: 392, z: -50 } }],
  // over the railing into a net: meant. Past the net's rim nobody gets (edges.ts)
  leaps: NETS.map(({ side, x0, x1 }) => ({ min: { x: x0, y: DECK - 1.6, z: MID + side * 11.4 - 2 }, max: { x: x1, y: DECK + 3, z: MID + side * 11.4 + 2 } })),
  open: true, stops: { stop: 'Goodnight Bridge' },
  spots: { stop: mark(-47.6, -2.6, EAST), rise: mark(-46, 0, EAST), gap: mark(-42, 0, SQUARE), edge: mark(-42, 9, SQUARE), hall: mark(-31, 0, EAST), window: mark(-5.6, 8.7, SQUARE), trader: mark(-37.75, -5.6, WEST), 'trader-keeper': mark(-40.05, -5.6, EAST), wards: mark(WARDS.x, -8.9, WARD), east: mark(31, 0, WEST), gate: mark(-62, 0, EAST), ...loftSpots },
};
