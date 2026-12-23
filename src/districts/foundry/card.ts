// D11, The Foundry, levels 10 to 12: the last street before the river, and the only one in the city whose light is poured.
//
//   Shape      a street 15 m wide that bends once, on the roof of the river hall; at its head the gate in the flood wall, at its end the low houses.
//   Moving     round the melt: over iron plates, or in one jump. While it is cold one walks where one likes.
//   Light      every three minutes a furnace is tapped and the melt runs down a channel through the street. Then the whole street darkens with the cooling iron.
//   Landmark   the furnace at the head of the channel, with a white mouth; and behind it the gate.
//   Trade      bars, bed frames, moulds. One counter with no sign, and one does not haggle there.
//   Runs it    Master Lo, sixty, deaf in one ear: she taps the iron and listens.
//   People     founders in aprons, carriers with bars, torch men who cut up what comes through the gate.
//   Only here  a sword made while you wait.
//   Sound      hammers, each shop with its own note; the roar at the tap; and iron that ticks as it cools.
//   Next to    Riverside behind the gate, the Black Streets under the floor, First Station beyond the river.
import type { Card } from '../../zone/city/district';
import { DECK, mark } from './where';

export const card: Card = {
  id: 'foundry', number: 11, name: 'The Foundry',
  box: { min: { x: -78.6, y: DECK - 2, z: 104 }, max: { x: -46, y: DECK + 20, z: 137 } },
  walk: [{ min: { x: -78.6, y: DECK - .5, z: 104 }, max: { x: -46, y: DECK + 9, z: 137 } }],
  // the plain workshops, which stay solid: the west row and the east row, and not the floor
  covers: [{ min: { x: -78.4, y: DECK - .1, z: 107 }, max: { x: -69, y: DECK + 9, z: 134.4 } }, { min: { x: -54.9, y: DECK - .1, z: 103.6 }, max: { x: -46.5, y: DECK + 9, z: 131.6 } }],
  // the plain city's stalls, signs and awnings in this piece
  unpainted: [{ min: { x: -78.6, y: DECK - .1, z: 106.6 }, max: { x: -46, y: DECK + 14, z: 134.4 } }],
  spots: { head: mark(26.5, .8), channel: mark(35, 1), plate: mark(36.2, -1.2, -90), grille: mark(37.8, 3, -90), bed: mark(49, .4, -30), end: mark(55, .6, 180) },
};
