// The hidden climbs of the upper districts by keys, as climbs.mjs plays those below: the red cloth's place, his line, the view, the chest.
import { one } from './climbs.mjs';

export const save = 'after-mission-6', as = { level: 20, coins: 100 };
const HIGH = [
  { id: 'station-road', stop: 'station-road/travel', what: 'the station roof', from: [187.3, 250.1, 23.2], iron: [188.6, 19.7], floor: 259.57, view: [188.2, 16.4], chest: [188.4, 10] },
  { id: 'engine-row', what: 'the last tin roof', from: [-230.2, 450.5, -178.5], iron: [-233.7, -184.5], floor: 456.6, view: [-232.2, -188.5], chest: [-235.3, -189.8] },
  { id: 'four-towers', what: 'the canopy', from: [130.2, 330.1, -194.6], iron: [135.1, -189.7], floor: 335.7, view: [133.8, -184.5], chest: [135.8, -182], rounds: 25 },
];
export default HIGH.map(one);
