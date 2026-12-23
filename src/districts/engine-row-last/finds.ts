// What brings one to the last street: the bench at its end, over the gorge, from which one sees down to where everybody begins.
import type { Finds } from '../../zone/finds';
import { BENCH, ROAD } from './where';

const RAD = Math.PI / 180;
export const finds: Finds = { views: [{ id: 'last-lights', name: 'The last lights', on: { at: { x: BENCH.x - .5, y: ROAD + .05, z: BENCH.z - .6 }, facing: BENCH.turn * RAD }, from: 5 * RAD, to: 125 * RAD, shows: 60, down: .35 }], hidden: [] };
