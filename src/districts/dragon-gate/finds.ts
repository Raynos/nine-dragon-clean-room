// What there is to find on Dragon Gate Square while he is in it. It is home: no camps, no contracts of a fight; things to find and two places to look out from.
import type { Finds } from '../../zone/finds';
import { GALLERIES } from './opening';
import { FLOOR, HOUSES } from './plan';

/** `turn` in degrees: 0 looks south to the temple, 90 east */
const on = (x: number, y: number, z: number, turn: number): { on: { at: { x: number; y: number; z: number }; facing: number } } => ({ on: { at: { x, y: y + .05, z }, facing: turn * Math.PI / 180 } }), [UP, DOWN] = GALLERIES;
export const finds: Finds = {
  views: [
    /* (3 m before a new player as he begins, beside his first arrow) */ { id: 'opening', name: 'The opening', unlit: 'm1', ...on(-9.65, FLOOR, 117.6, 90), from: 2.6, to: 0.7, shows: 34, down: .42 },
    // from the terrace's corner by the bridge: the New Tower, and round to the sea and the hills (not in the lane before it: that is 1.7 m wide, and the telescope closed half of it)
    { id: 'south-edge', name: 'South edge', ...on(33, FLOOR, 146.5, 95), from: 1.9, to: .85, shows: 90, down: .05 },
    // (on its south-east corner: further north the lens hung over the roof of the shed up here, and that was half of the picture)
    { id: 'high-roof', name: 'High roof', ...on(-19.4, HOUSES.w5![4], 132.3, 90), from: 2.7, to: .5, shows: 90, down: .3 },
  ],
  hidden: [
    // seen from the railing across the opening, on the lower gallery's far side
    { id: 'net', look: 'red-chest', ...on(10.4, DOWN, 114.6, 270), holds: { base: 'step-boots', grade: 1 } },
    // under the upper stair, and in the far corner of each gallery
    { id: 'gallery', look: 'keepsake-box', ...on(10.35, UP, 123.3, 45), holds: { pockets: 5 } }, { id: 'low-corner', look: 'pipa-case', ...on(-8.3, DOWN, 104.75, 225), holds: { pockets: 7 } },
    // behind the temple before its shrine (art.ts), on the lookout before the gate, and between the tea house and the wall
    { id: 'temple', look: 'bundle', paint: 'red', ...on(-2.4, FLOOR, 142.95, 0), holds: { pockets: 4 } }, { id: 'lookout', look: 'cane-case', ...on(-9.2, 248.95, 74.1, 180), holds: { pockets: 4 } }, { id: 'tea-house', look: 'shoulder-bag', paint: 'oxblood', ...on(-18.3, FLOOR, 97.1, 0), holds: { base: 'reed-hat', grade: 1 } },
    // on the roofs, by his line (hooks.ts): the tea house and the corner house from the deck, the others from roof to roof
    { id: 'tea-roof', look: 'parcel-stack', ...on(-17.2, HOUSES.tea![4], 94.4, 270), holds: { pockets: 6 } }, { id: 'corner-roof', look: 'valise', paint: 'green', ...on(19.2, HOUSES.corner![4], 100.6, 45), holds: { pockets: 8 } }, { id: 'behind-chimney', look: 'satchel', ...on(-27.5, HOUSES.w3![4], 112.6, 315), holds: { pockets: 9 } },
    { id: 'pigeon-roof', look: 'kitbag', paint: 'olive', ...on(-20, HOUSES.w6![4], 141.9, 45), holds: { base: 'plate-coat', grade: 2 } }, { id: 'stair-house', look: 'suitcase', paint: 'brown', ...on(29.5, HOUSES.e3![4], 105.5, 135), holds: { base: 'opera-hat', grade: 2 } }, { id: 'east-tower', look: 'iron-chest', ...on(29.4, HOUSES.e4![4], 122.5, 45), holds: { base: 'roof-boots', grade: 2 } },
    // in the home on the roof in the south-east, in by its door, its window or its hatch (rooms.ts)
    { id: 'roof-home', look: 'iron-chest', ...on(25.4, HOUSES.e6![4], 141.5, 180), holds: { base: 'rail-jian', grade: 2 } },
  ],
};
